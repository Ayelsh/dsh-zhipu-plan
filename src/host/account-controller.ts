/**
 * Account lifecycle, sign-in flow, credential persistence, token health
 * supervision, and plan-key resolution for `ZhipuPlanService`.
 *
 * @module dsh-zhipu-plan/host/account-controller
 */

import type { Context } from '@deepseek-ai/cordis'
import type { AuthorizationFlow, AuthorizationSession } from '@deepseek-ai/dsh-authorization'
import type { CredentialRecord } from '@deepseek-ai/dsh-credentials'
import { credentialRef } from '@deepseek-ai/dsh-credentials'
import { RemoteError } from '@deepseek-ai/dsh-typert-protocol'
import { zhipuPlanError } from './errors.ts'
import { LoginError, runLoginAttempt } from './login.ts'
import { PlanKeyError, resolvePlanKey } from './plan-key.ts'
import { accountRecordKey, readAccountPayload, type ZhipuPlanAccountPayload } from './record.ts'
import { ZhipuAuthRelay, createPollToken, type RelayPollReady } from './relay.ts'
import { TokenHealthCoordinator, inspectTokenHealth, parseJwtExpMs } from './token-health.ts'
import type {
  ZhipuPlanAccountView,
  ZhipuPlanDeployment,
  ZhipuPlanKind,
  ZhipuPlanLoginState,
  ZhipuPlanStatus,
} from './types.ts'

export interface AccountControllerConfig {
  readonly relayBaseUrl: string
  readonly requestTimeoutMs: number
  readonly loginTimeoutMs: number
  readonly bigmodelApiOrigin: string
  readonly zaiApiOrigin: string
  readonly planKeyEnvs: { readonly bigmodel: string; readonly zai: string }
}

/** The organization scope one stored account carries, when its plan is scoped to one. */
export function accountScope(
  account: ZhipuPlanAccountPayload,
): { readonly organizationId: string; readonly projectId: string } | undefined {
  const { organizationId, projectId } = account
  return organizationId === undefined || projectId === undefined ? undefined : { organizationId, projectId }
}

/** Decode one compact JWT's `exp` claim to epoch ms, or undefined when unusable. */
export const jwtExpiryMs = parseJwtExpMs

/**
 * Project the stored account onto its redacted browser view.
 * @param payload - the parsed account record.
 * @param now - current epoch milliseconds.
 * @returns the redacted account view; tokens stay behind.
 */
export function accountView(payload: ZhipuPlanAccountPayload, now: number): ZhipuPlanAccountView {
  const health = inspectTokenHealth(payload, now)
  return {
    deployment: payload.deployment,
    planKind: payload.planKind,
    accountId: payload.accountId,
    accountLabel: payload.accountLabel,
    ...payload.organizationId === undefined ? {} : { organizationId: payload.organizationId },
    ...payload.projectId === undefined ? {} : { projectId: payload.projectId },
    ...payload.organizationName === undefined ? {} : { organizationName: payload.organizationName },
    ...payload.projectName === undefined ? {} : { projectName: payload.projectName },
    ...health.accessTokenExpiresAt === undefined ? {} : { accessTokenExpiresAt: health.accessTokenExpiresAt },
    ...health.jwtExpiresAt === undefined ? {} : { jwtExpiresAt: health.jwtExpiresAt },
    jwtExpired: health.expired,
  }
}

/**
 * Build the JSON-only CredentialRecord written to the credential store.
 * Drops optional fields whose values are undefined because the store rejects `undefined`.
 */
export function accountGrant(payload: ZhipuPlanAccountPayload): CredentialRecord {
  const {
    accessTokenExpiresAt,
    jwtExpiresAt,
    organizationId,
    projectId,
    organizationName,
    projectName,
    invalidatedAt,
    ...required
  } = payload
  return {
    kind: 'grant',
    payload: {
      ...required,
      ...accessTokenExpiresAt === undefined ? {} : { accessTokenExpiresAt },
      ...jwtExpiresAt === undefined ? {} : { jwtExpiresAt },
      ...organizationId === undefined ? {} : { organizationId },
      ...projectId === undefined ? {} : { projectId },
      ...organizationName === undefined ? {} : { organizationName },
      ...projectName === undefined ? {} : { projectName },
      ...invalidatedAt === undefined ? {} : { invalidatedAt },
    },
  }
}

/** Assemble the account payload one finished sign-in stores. */
export function accountPayloadFor(
  deployment: ZhipuPlanDeployment,
  planKind: ZhipuPlanKind,
  ready: RelayPollReady,
): ZhipuPlanAccountPayload {
  return {
    deployment,
    planKind,
    accountId: ready.accountId,
    accountLabel: ready.accountName ?? ready.accountEmail ?? ready.accountId,
    accessToken: ready.accessToken,
    zcodeJwt: ready.zcodeJwt,
    accessTokenExpiresAt: jwtExpiryMs(ready.accessToken),
    jwtExpiresAt: jwtExpiryMs(ready.zcodeJwt),
    signedInAt: Date.now(),
  }
}

export interface AccountControllerDeps {
  readonly ctx: Context
  readonly getConfig: () => AccountControllerConfig
  readonly syncProviderRoutes: () => Promise<void>
  readonly onAccountStateChanged: () => void
  readonly now?: () => number
}

/** Owns Zhipu sign-in state, token health recovery, account storage, and plan key resolution. */
export class AccountController {
  private readonly deps: AccountControllerDeps
  private readonly relay: ZhipuAuthRelay
  readonly tokenHealth: TokenHealthCoordinator
  private currentLoginState: ZhipuPlanLoginState = { state: 'idle' }
  private requestedDeployment: ZhipuPlanDeployment = 'zai'
  private requestedPlanKind: ZhipuPlanKind = 'individual-coding-plan'

  constructor(deps: AccountControllerDeps) {
    this.deps = deps
    const config = deps.getConfig()
    this.relay = new ZhipuAuthRelay(config.relayBaseUrl, config.requestTimeoutMs)
    this.tokenHealth = new TokenHealthCoordinator({
      credentials: deps.ctx.credentials,
      getPlanKeyEnvs: () => this.deps.getConfig().planKeyEnvs,
      getOrigins: () => this.deps.getConfig(),
      persistGrant: async payload => {
        await this.deps.ctx.credentials.modifyRecord(accountRecordKey(), () => Promise.resolve(accountGrant(payload)))
      },
      onInvalidated: async () => {
        await this.deps.syncProviderRoutes().catch((error: unknown) => {
          this.deps.ctx.logger.warn('zhipu-plan: route clear on invalidation failed: %s', error)
        })
        this.currentLoginState = { state: 'idle' }
        this.deps.onAccountStateChanged()
      },
      now: deps.now,
      logger: deps.ctx.logger,
    })
  }

  private now(): number {
    return this.deps.now?.() ?? Date.now()
  }

  /** Run startup expiration check, clearing derived credentials & routes if already expired. */
  async initialize(): Promise<void> {
    await this.tokenHealth.ensureStartupIntegrity()
    await this.deps.syncProviderRoutes().catch((error: unknown) => {
      this.deps.ctx.logger.warn('zhipu-plan: provider route sync failed: %s', error)
    })
  }

  /** Register the authorization flow on the host seam. */
  loginFlow(): AuthorizationFlow {
    return {
      key: accountRecordKey(),
      label: 'Zhipu coding plan',
      methods: [{ id: 'browser', label: 'Sign in with the browser' }],
      run: session => this.runLogin(session, this.requestedDeployment, this.requestedPlanKind),
    }
  }

  async status(): Promise<ZhipuPlanStatus> {
    const payload = await this.account()
    if (payload === undefined) return { state: 'signed-out' }
    const now = this.now()
    const health = inspectTokenHealth(payload, now)
    if (health.expired) {
      await this.tokenHealth.invalidateIfMatched(payload)
      const latest = await this.account()
      if (latest === undefined) return { state: 'signed-out' }
      return { state: 'expired', account: accountView(latest, this.now()) }
    }
    return { state: 'signed-in', account: accountView(payload, now) }
  }

  async account(): Promise<ZhipuPlanAccountPayload | undefined> {
    try {
      const record = await this.deps.ctx.credentials.readRecord(accountRecordKey())
      return readAccountPayload(record)
    } catch (error) {
      throw zhipuPlanError('zhipu-plan/rejected', 'the stored Zhipu account record is unreadable', {
        reason: 'account-record-unreadable',
        cause: error,
      })
    }
  }

  async requireAccount(): Promise<ZhipuPlanAccountPayload> {
    const payload = await this.account()
    if (payload === undefined) {
      throw zhipuPlanError('zhipu-plan/not-signed-in', 'no Zhipu account is signed in', { reason: 'not-signed-in' })
    }
    if (inspectTokenHealth(payload, this.now()).expired) {
      await this.tokenHealth.invalidateIfMatched(payload)
      throw zhipuPlanError('zhipu-plan/token-expired', 'Zhipu sign-in has expired; sign in again', { reason: 'token-expired' })
    }
    return payload
  }

  planKeyRef(deployment: ZhipuPlanDeployment) {
    return credentialRef(this.deps.getConfig().planKeyEnvs[deployment])
  }

  async planKeyFor(account: ZhipuPlanAccountPayload): Promise<string> {
    if (account.planKind === 'start-plan') return account.zcodeJwt
    const resolved = await this.deps.ctx.credentials.resolve(this.planKeyRef(account.deployment))
    const value = resolved?.value
    if (value === undefined || value === '') {
      throw zhipuPlanError('zhipu-plan/not-signed-in', 'no plan credential is stored; sign in again', { reason: 'no-plan-key' })
    }
    return value
  }

  async refreshCredential(): Promise<{ accepted: true }> {
    const account = await this.requireAccount()
    const refreshed = await this.storePlanCredential(account)
    await this.deps.ctx.credentials.modifyRecord(accountRecordKey(), () => Promise.resolve(accountGrant(refreshed)))
    this.deps.onAccountStateChanged()
    return { accepted: true }
  }

  async handleUpstreamError(account: ZhipuPlanAccountPayload, error: unknown): Promise<boolean> {
    return await this.tokenHealth.handleUpstreamError(account, error)
  }

  async beginLogin(
    deployment: ZhipuPlanDeployment,
    planKind: ZhipuPlanKind,
    signal: AbortSignal,
  ): Promise<{ accepted: true }> {
    const { authorization } = this.deps.ctx
    if (authorization.describe(accountRecordKey()) === undefined) {
      throw zhipuPlanError('zhipu-plan/rejected', 'the sign-in flow is not registered', { reason: 'no-flow' })
    }
    if (this.currentLoginState.state === 'waiting') {
      throw zhipuPlanError('zhipu-plan/rejected', 'a sign-in is already running', { reason: 'already-waiting' })
    }
    this.requestedDeployment = deployment
    this.requestedPlanKind = planKind
    this.currentLoginState = { state: 'waiting' }
    const outcome = await authorization.begin({
      key: accountRecordKey(),
      interaction: {
        notify: (notice) => {
          this.currentLoginState = { state: 'waiting', ...notice.url === undefined ? {} : { authorizeUrl: notice.url } }
        },
        prompt: () => Promise.reject(new RemoteError('zhipu-plan/rejected', 'this sign-in asks no questions', { reason: 'no-prompt' })),
      },
      signal,
    })
    this.currentLoginState = outcome.status === 'authorized' ? { state: 'signed-in' } : { state: 'idle' }
    return { accepted: true }
  }

  loginState(): ZhipuPlanLoginState {
    return this.currentLoginState
  }

  cancelLogin(): void {
    this.deps.ctx.authorization.cancel(accountRecordKey())
  }

  async logout(): Promise<void> {
    await this.deps.ctx.credentials.deleteRecord(accountRecordKey())
    this.onSignedOut()
  }

  onSignedOut(): void {
    void this.deps.ctx.credentials.unset(this.planKeyRef('bigmodel'))
    void this.deps.ctx.credentials.unset(this.planKeyRef('zai'))
    void this.deps.syncProviderRoutes().catch((error: unknown) => {
      this.deps.ctx.logger.warn('zhipu-plan: provider route sync failed: %s', error)
    })
    this.currentLoginState = { state: 'idle' }
    this.deps.onAccountStateChanged()
  }

  private async runLogin(
    session: AuthorizationSession,
    deployment: ZhipuPlanDeployment,
    planKind: ZhipuPlanKind,
  ): Promise<void> {
    const config = this.deps.getConfig()
    let ready: RelayPollReady
    try {
      ready = await runLoginAttempt({
        relay: this.relay,
        deployment,
        pollToken: createPollToken(),
        clock: {
          now: () => Date.now(),
          sleep: ms => new Promise((resolve, reject) => {
            const timer = setTimeout(() => { resolve() }, ms)
            session.signal.addEventListener('abort', () => {
              clearTimeout(timer)
              reject(new Error('authorization cancelled'))
            }, { once: true })
          }),
        },
        timeoutMs: config.loginTimeoutMs,
        signal: session.signal,
        onAuthorizeUrl: (flow) => {
          session.notify({
            message: 'Continue in your browser to finish the Zhipu coding-plan sign-in.',
            url: flow.authorizeUrl,
          })
        },
      })
    } catch (error) {
      if (session.signal.aborted) throw error
      const message = error instanceof LoginError ? error.message : 'Authorization failed unexpectedly.'
      this.currentLoginState = { state: 'failed', message }
      throw error
    }
    if (session.signal.aborted) throw new Error('authorization cancelled')
    const account = await this.storePlanCredential(accountPayloadFor(deployment, planKind, ready))
    await this.deps.ctx.credentials.modifyRecord(accountRecordKey(), () => Promise.resolve(accountGrant(account)))
    await this.deps.syncProviderRoutes()
    this.deps.onAccountStateChanged()
    this.currentLoginState = { state: 'signed-in' }
  }

  private async storePlanCredential(account: ZhipuPlanAccountPayload): Promise<ZhipuPlanAccountPayload> {
    const config = this.deps.getConfig()
    let resolution
    try {
      resolution = await resolvePlanKey({
        deployment: account.deployment,
        planKind: account.planKind,
        account,
        origins: {
          bigmodelApiOrigin: config.bigmodelApiOrigin,
          zaiApiOrigin: config.zaiApiOrigin,
        },
        requestTimeoutMs: config.requestTimeoutMs,
        signal: undefined,
      })
    } catch (error) {
      if (error instanceof PlanKeyError) {
        throw zhipuPlanError(error.code, error.message, { cause: error })
      }
      throw zhipuPlanError('zhipu-plan/network', 'the plan service could not be reached', { cause: error })
    }
    await this.deps.ctx.credentials.set(this.planKeyRef(account.deployment), resolution.key)
    const previous = account.deployment === 'bigmodel' ? 'zai' : 'bigmodel'
    await this.deps.ctx.credentials.unset(this.planKeyRef(previous))
    const clean: ZhipuPlanAccountPayload = { ...account, invalidatedAt: undefined }
    return resolution.scope === undefined ? clean : { ...clean, ...resolution.scope }
  }
}
