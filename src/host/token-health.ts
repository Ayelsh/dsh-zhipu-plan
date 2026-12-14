/**
 * Token expiration inspection, coalesced readonly `customerInfo` revocation
 * verification, and serialized generation-checked atomic invalidation for Zhipu
 * coding-plan credentials.
 *
 * @module dsh-zhipu-plan/host/token-health
 */

import type { Credentials } from '@deepseek-ai/dsh-credentials'
import { credentialRef } from '@deepseek-ai/dsh-credentials'
import { accountRecordKey, readAccountPayload, type ZhipuPlanAccountPayload } from './record.ts'
import type { ZhipuPlanDeployment } from './types.ts'

/** Error subclass preserving HTTP status and body metadata for auth anomaly inspection. */
export class UpstreamResponseError extends Error {
  readonly status: number
  readonly bodyText: string
  readonly code: number | undefined

  constructor(message: string, status: number, bodyText: string, code?: number) {
    super(message)
    this.name = 'UpstreamResponseError'
    this.status = status
    this.bodyText = bodyText
    this.code = code
  }
}

export interface TokenExpiryReport {
  readonly jwtExpiresAt: number | undefined
  readonly accessTokenExpiresAt: number | undefined
  readonly jwtExpired: boolean
  readonly accessTokenExpired: boolean
  readonly invalidated: boolean
  readonly expired: boolean
}

export interface HttpAuthSignal {
  readonly status: number
  readonly bodyText: string
  readonly code?: number
}

/** Decode compact JWT `exp` claim to epoch ms, or undefined when opaque/invalid. */
export function parseJwtExpMs(token: string): number | undefined {
  const parts = token.split('.')
  if (parts.length !== 3) return undefined
  try {
    const json = atob((parts[1] as string).replaceAll('-', '+').replaceAll('_', '/'))
    const payload: unknown = JSON.parse(json)
    if (typeof payload !== 'object' || payload === null) return undefined
    const exp = (payload as Record<string, unknown>)['exp']
    return typeof exp === 'number' && Number.isFinite(exp) ? exp * 1_000 : undefined
  } catch {
    return undefined
  }
}

/** Inspect both `zcodeJwt` and `accessToken` expiries (plus explicit invalidation). */
export function inspectTokenHealth(account: ZhipuPlanAccountPayload, now: number): TokenExpiryReport {
  const jwtExpiresAt = account.jwtExpiresAt ?? parseJwtExpMs(account.zcodeJwt)
  const accessTokenExpiresAt = account.accessTokenExpiresAt ?? parseJwtExpMs(account.accessToken)
  const jwtExpired = jwtExpiresAt !== undefined && jwtExpiresAt <= now
  const accessTokenExpired = accessTokenExpiresAt !== undefined && accessTokenExpiresAt <= now
  const invalidated = account.invalidatedAt !== undefined
  return {
    jwtExpiresAt,
    accessTokenExpiresAt,
    jwtExpired,
    accessTokenExpired,
    invalidated,
    expired: jwtExpired || accessTokenExpired || invalidated,
  }
}

/** Classify whether an upstream failure is direct 401 revocation, ambiguous, or benign. */
export function classifyHttpAuthSignal(signal: HttpAuthSignal): 'revoked' | 'ambiguous' | 'none' {
  if (signal.status >= 500) return 'none'
  if (signal.status === 401 || signal.code === 401) return 'revoked'
  if (signal.status === 403) return 'ambiguous'
  if (signal.status >= 200 && signal.status < 300 && signal.bodyText.trim() === '') return 'ambiguous'
  return 'none'
}

export function extractAuthSignal(error: unknown): HttpAuthSignal | undefined {
  if (error instanceof UpstreamResponseError) {
    return { status: error.status, bodyText: error.bodyText, code: error.code }
  }
  if (error !== null && typeof error === 'object') {
    const candidate = error as { status?: unknown; bodyText?: unknown; code?: unknown }
    if (typeof candidate.status === 'number') {
      return {
        status: candidate.status,
        bodyText: typeof candidate.bodyText === 'string' ? candidate.bodyText : '',
        code: typeof candidate.code === 'number' ? candidate.code : undefined,
      }
    }
  }
  return undefined
}

export interface TokenHealthDeps {
  readonly credentials: Credentials
  readonly getPlanKeyEnvs: () => { readonly bigmodel: string; readonly zai: string }
  readonly getOrigins: () => { readonly bigmodelApiOrigin: string; readonly zaiApiOrigin: string; readonly requestTimeoutMs: number }
  readonly persistGrant: (payload: ZhipuPlanAccountPayload) => Promise<void>
  readonly onInvalidated: () => Promise<void> | void
  readonly now?: () => number
  readonly logger: { readonly warn: (format: string, ...args: unknown[]) => void }
}

/**
 * Serializes credential revocation and deduplicates readonly `customerInfo`
 * verification probes while protecting newer concurrent logins via generation
 * checks (`accountId` + `signedInAt` + tokens).
 */
export class TokenHealthCoordinator {
  private readonly deps: TokenHealthDeps
  private readonly inflightProbes = new Map<string, Promise<boolean>>()
  private invalidationChain: Promise<boolean> = Promise.resolve(false)

  constructor(deps: TokenHealthDeps) {
    this.deps = deps
  }

  /** Ensure expired accounts have their derived keys, routes, and MCP registrations cleared. */
  async ensureStartupIntegrity(): Promise<ZhipuPlanAccountPayload | undefined> {
    const account = readAccountPayload(await this.deps.credentials.readRecord(accountRecordKey()))
    if (account === undefined) return undefined
    const health = inspectTokenHealth(account, this.clock())
    if (health.expired) {
      await this.invalidateIfMatched(account)
      return readAccountPayload(await this.deps.credentials.readRecord(accountRecordKey()))
    }
    return account
  }

  /**
   * Handle a thrown error from a business/billing/reset request tied to `account`.
   * Returns `true` if the account was confirmed revoked and invalidated.
   */
  async handleUpstreamError(account: ZhipuPlanAccountPayload, error: unknown): Promise<boolean> {
    const signal = extractAuthSignal(error)
    if (signal === undefined) return false
    const kind = classifyHttpAuthSignal(signal)
    if (kind === 'none') return false
    if (kind === 'revoked') {
      return await this.invalidateIfMatched(account)
    }
    const confirmed = await this.verifyRevocationReadonly(account.deployment, account.accessToken)
    if (!confirmed) return false
    return await this.invalidateIfMatched(account)
  }

  /** Serialized, generation-checked invalidation of derived credentials, routes, and MCP servers. */
  invalidateIfMatched(snapshot: ZhipuPlanAccountPayload): Promise<boolean> {
    const run = async (): Promise<boolean> => {
      const record = await this.deps.credentials.readRecord(accountRecordKey())
      const current = readAccountPayload(record)
      if (current === undefined) return false
      if (
        current.accountId !== snapshot.accountId
        || current.signedInAt !== snapshot.signedInAt
        || current.accessToken !== snapshot.accessToken
        || current.zcodeJwt !== snapshot.zcodeJwt
      ) {
        return false
      }
      const now = this.clock()
      if (current.invalidatedAt === undefined) {
        const next: ZhipuPlanAccountPayload = {
          ...current,
          invalidatedAt: now,
        }
        await this.deps.persistGrant(next)
      }
      const envs = this.deps.getPlanKeyEnvs()
      await Promise.all([
        this.deps.credentials.unset(credentialRef(envs.bigmodel)).catch(() => {}),
        this.deps.credentials.unset(credentialRef(envs.zai)).catch(() => {}),
      ])
      await this.deps.onInvalidated()
      return true
    }
    const next = this.invalidationChain.then(run, run)
    this.invalidationChain = next.catch((error: unknown) => {
      this.deps.logger.warn('zhipu-plan: token invalidation failed: %s', error)
      return false
    })
    return next
  }

  private clock(): number {
    return this.deps.now?.() ?? Date.now()
  }

  private verifyRevocationReadonly(deployment: ZhipuPlanDeployment, accessToken: string): Promise<boolean> {
    const key = `${deployment}:${accessToken}`
    const existing = this.inflightProbes.get(key)
    if (existing !== undefined) return existing
    const probe = this.runCustomerInfoProbe(deployment, accessToken).finally(() => {
      this.inflightProbes.delete(key)
    })
    this.inflightProbes.set(key, probe)
    return probe
  }

  private async runCustomerInfoProbe(deployment: ZhipuPlanDeployment, accessToken: string): Promise<boolean> {
    const origins = this.deps.getOrigins()
    const origin = (deployment === 'zai' ? origins.zaiApiOrigin : origins.bigmodelApiOrigin).replace(/\/+$/u, '')
    try {
      const response = await fetch(`${origin}/api/biz/customer/getCustomerInfo`, {
        headers: { Authorization: accessToken },
        signal: AbortSignal.timeout(origins.requestTimeoutMs),
      })
      const text = await response.text()
      if (response.status >= 500) return false
      if (response.status === 401) return true
      if (deployment === 'bigmodel' && response.status === 200 && text.trim() === '') return true
      if (text.trim() !== '') {
        try {
          const parsed = JSON.parse(text) as { code?: unknown }
          if (parsed?.code === 401) return true
        } catch { /* non-JSON 2xx/403 is not confirmed revocation */ }
      }
      return false
    } catch {
      // Network timeouts/transients never log the user out.
      return false
    }
  }
}
