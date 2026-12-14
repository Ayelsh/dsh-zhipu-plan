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
  readonly zcodeAppVersion?: string
  readonly planKeyEnvs: { readonly bigmodel: string; readonly zai: string }
}

const PAT_REFRESH_LEAD_MS = 120_000

function loginErrorMessage(error: unknown): string {
  if (error instanceof LoginError || error instanceof PlanKeyError || error instanceof RemoteError) {
    return error.message
  }
  if (error instanceof Error && error.message.trim() !== '') {
    return error.message.trim()
  }
  return 'Authorization failed unexpectedly.'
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
    planKeyExpiresAt,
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
      ...planKeyExpiresAt === undefined ? {} : { planKeyExpiresAt },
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
  private inflightPlanKeyRefresh: Promise<string> | undefined
  private loginGeneration = 0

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
    const hasValue = typeof value === 'string' && value !== ''
    const expiresAt = account.planKeyExpiresAt
    const now = this.now()
    const needsRefresh = !hasValue || (expiresAt !== undefined && now >= expiresAt - PAT_REFRESH_LEAD_MS)
    if (!needsRefresh) return value
    try {
      return await this.refreshStoredPlanKey(account)
    } catch (error) {
      // Proactive PAT refresh tolerates transient failures while the cached PAT is still within lifetime.
      if (hasValue && (expiresAt === undefined || now < expiresAt)) {
        return value
      }
      throw error
    }
  }

  private refreshStoredPlanKey(account: ZhipuPlanAccountPayload): Promise<string> {
    if (this.inflightPlanKeyRefresh !== undefined) return this.inflightPlanKeyRefresh
    const pending = (async (): Promise<string> => {
      const updated = await this.storePlanCredential(account)
      await this.deps.ctx.credentials.modifyRecord(accountRecordKey(), (current) => {
        const parsed = readAccountPayload(current)
        if (parsed !== undefined && parsed.signedInAt !== account.signedInAt) return Promise.resolve(current)
        return Promise.resolve(accountGrant(updated))
      })
      await this.deps.syncProviderRoutes().catch((error: unknown) => {
        this.deps.ctx.logger.warn('zhipu-plan: route sync after PAT refresh failed: %s', error)
      })
      const refreshed = await this.deps.ctx.credentials.resolve(this.planKeyRef(account.deployment))
      const value = refreshed?.value
      if (typeof value !== 'string' || value === '') {
        throw zhipuPlanError('zhipu-plan/not-signed-in', 'no plan credential is stored; sign in again', { reason: 'no-plan-key' })
      }
      return value
    })().finally(() => {
      if (this.inflightPlanKeyRefresh === pending) this.inflightPlanKeyRefresh = undefined
    })
    this.inflightPlanKeyRefresh = pending
    return pending
  }

  async refreshCredential(): Promise<{ accepted: true }> {
    const account = await this.requireAccount()
    const refreshed = await this.storePlanCredential(account)
    await this.deps.ctx.credentials.modifyRecord(accountRecordKey(), () => Promise.resolve(accountGrant(refreshed)))
    await this.deps.syncProviderRoutes().catch((error: unknown) => {
      this.deps.ctx.logger.warn('zhipu-plan: route sync after credential refresh failed: %s', error)
    })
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
    const generation = ++this.loginGeneration
    this.currentLoginState = { state: 'waiting' }
    try {
      const outcome = await authorization.begin({
        key: accountRecordKey(),
        interaction: {
          notify: (notice) => {
            if (generation === this.loginGeneration) {
              this.currentLoginState = { state: 'waiting', ...notice.url === undefined ? {} : { authorizeUrl: notice.url } }
            }
          },
          prompt: () => Promise.reject(new RemoteError('zhipu-plan/rejected', 'this sign-in asks no questions', { reason: 'no-prompt' })),
        },
        signal,
      })
      if (generation === this.loginGeneration) {
        this.currentLoginState = outcome.status === 'authorized' ? { state: 'signed-in' } : { state: 'idle' }
      }
      return { accepted: true }
    } catch (error) {
      if (generation === this.loginGeneration && this.currentLoginState.state === 'waiting') {
        this.currentLoginState = signal.aborted ? { state: 'idle' } : { state: 'failed', message: loginErrorMessage(error) }
      }
      throw error
    }
  }

  loginState(): ZhipuPlanLoginState {
    return this.currentLoginState
  }

  cancelLogin(): void {
    this.deps.ctx.authorization.cancel(accountRecordKey())
    if (this.currentLoginState.state === 'waiting') {
      this.loginGeneration += 1
      this.currentLoginState = { state: 'idle' }
    }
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
    const generation = this.loginGeneration
    try {
      const ready = await runLoginAttempt({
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
      if (session.signal.aborted) throw new Error('authorization cancelled')
      const account = await this.storePlanCredential(accountPayloadFor(deployment, planKind, ready))
      await this.deps.ctx.credentials.modifyRecord(accountRecordKey(), () => Promise.resolve(accountGrant(account)))
      await this.deps.syncProviderRoutes()
      this.deps.onAccountStateChanged()
      if (generation === this.loginGeneration) {
        this.currentLoginState = { state: 'signed-in' }
      }
    } catch (error) {
      if (generation === this.loginGeneration) {
        this.currentLoginState = session.signal.aborted
          ? { state: 'idle' }
          : { state: 'failed', message: loginErrorMessage(error) }
      }
      throw error
    }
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
        ...config.zcodeAppVersion === undefined ? {} : { clientVersion: config.zcodeAppVersion },
        requestTimeoutMs: config.requestTimeoutMs,
        signal: undefined,
        ...this.deps.now === undefined ? {} : { now: this.deps.now },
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
    const clean: ZhipuPlanAccountPayload = {
      ...account,
      invalidatedAt: undefined,
      ...resolution.expiresAt === undefined ? {} : { planKeyExpiresAt: resolution.expiresAt },
      ...resolution.scope === undefined ? {} : resolution.scope,
    }
    return clean
  }
}
