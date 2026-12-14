/**
 * Read-side client coordinating quota (Coding Plan monitor & Start Plan billing
 * balance), booster packs, usage breakdowns, official MCP quota, and reset
 * operations for the signed-in Zhipu account.
 *
 * @module dsh-zhipu-plan/host/monitor-client
 */

import { accountScope } from './account-controller.ts'
import { fetchBoosterPack } from './booster-pack.ts'
import { zhipuPlanError } from './errors.ts'
import { fetchMcpQuota } from './mcp-quota.ts'
import {
  ACTIVITY_CHUNK_DAYS,
  CREDIT_CHUNK_DAYS,
  USAGE_CHUNK_DAYS,
  fetchActivity,
  fetchCreditSummary,
  fetchDecodeSpeed,
  fetchModelUsage,
  fetchSubscriptionList,
  fetchToolUsage,
  mergeDecodeSpeed,
  mergeModelUsage,
  mergeToolUsage,
  usageWindow,
  usageWindows,
} from './monitor.ts'
import { fetchQuota, pickPrimaryLimit } from './quota.ts'
import type { ZhipuPlanAccountPayload } from './record.ts'
import {
  fetchResetStatus,
  markResetHistoryRead,
  requestResetOpportunity,
  useReset,
  type ResetReadInput,
} from './reset.ts'
import { fetchStartPlanBalance } from './start-plan.ts'
import type {
  PlanActivitySummary,
  PlanBoosterPackSnapshot,
  PlanCreditSummary,
  PlanMcpQuotaSnapshot,
  PlanQuotaSnapshot,
  PlanResetClaim,
  PlanResetKind,
  PlanResetStatus,
  PlanSubscription,
  PlanUsageRange,
  PlanUsageReport,
} from './types.ts'

const QUOTA_MIN_INTERVAL_MS = 30_000

async function inBatches<T, R>(
  items: readonly T[],
  size: number,
  read: (item: T) => Promise<R>,
): Promise<R[]> {
  const readings: R[] = []
  for (let index = 0; index < items.length; index += size) {
    readings.push(...await Promise.all(items.slice(index, index + size).map(item => read(item))))
  }
  return readings
}

async function readBestEffort<T>(
  windows: readonly string[],
  read: (window: string) => Promise<T>,
  signal: AbortSignal | undefined,
  onFailure: (error: unknown) => void,
): Promise<T[]> {
  const readings = await inBatches(windows, 4, async (window): Promise<T | undefined> => {
    try {
      return await read(window)
    } catch (error) {
      if (signal?.aborted === true) throw error
      onFailure(error)
      return undefined
    }
  })
  return readings.filter((reading): reading is T => reading !== undefined)
}

export interface MonitorClientConfig {
  readonly bigmodelApiOrigin: string
  readonly zaiApiOrigin: string
  readonly zcodeApiOrigin: string
  readonly zcodeAppVersion: string
  readonly requestTimeoutMs: number
}

export interface MonitorClientDeps {
  readonly requireAccount: () => Promise<ZhipuPlanAccountPayload>
  readonly resolvePlanKey: (account: ZhipuPlanAccountPayload) => Promise<string>
  readonly handleUpstreamError: (account: ZhipuPlanAccountPayload, error: unknown) => Promise<boolean>
  readonly getConfig: () => MonitorClientConfig
  readonly logger: { readonly warn: (format: string, ...args: unknown[]) => void }
}

/** Coordinates quota, booster pack, monitor usage breakdowns, MCP quota, and reset endpoints. */
export class MonitorClient {
  private readonly deps: MonitorClientDeps
  private lastQuota: PlanQuotaSnapshot | undefined
  private quotaFetchStartedAt = 0

  constructor(deps: MonitorClientDeps) {
    this.deps = deps
  }

  /** Clear cached snapshots when the signed-in account changes or signs out. */
  clearCache(): void {
    this.lastQuota = undefined
    this.quotaFetchStartedAt = 0
  }

  async quota(signal: AbortSignal): Promise<PlanQuotaSnapshot> {
    const account = await this.deps.requireAccount()
    const config = this.deps.getConfig()
    const now = Date.now()
    const elapsed = now - this.quotaFetchStartedAt
    if (this.lastQuota !== undefined && elapsed < QUOTA_MIN_INTERVAL_MS) return this.lastQuota
    this.quotaFetchStartedAt = now
    let refused = false
    try {
      if (account.planKind === 'start-plan') {
        const fetched = await fetchStartPlanBalance({
          zcodeApiOrigin: config.zcodeApiOrigin,
          zcodeAppVersion: config.zcodeAppVersion,
          zcodeJwt: account.zcodeJwt,
          requestTimeoutMs: config.requestTimeoutMs,
          signal,
        })
        this.lastQuota = {
          deployment: account.deployment,
          fetchedAt: now,
          stale: false,
          limits: [],
          startPlan: fetched.startPlan,
          ...fetched.primary === undefined ? {} : { primary: fetched.primary },
        }
      } else {
        const key = await this.deps.resolvePlanKey(account)
        const scope = accountScope(account)
        const fetched = await fetchQuota({
          deployment: account.deployment,
          planKey: key,
          monitorOrigin: account.deployment === 'zai' ? config.zaiApiOrigin : config.bigmodelApiOrigin,
          ...scope === undefined ? {} : { scope },
          requestTimeoutMs: config.requestTimeoutMs,
          signal,
        })
        const primary = pickPrimaryLimit(fetched.limits)
        this.lastQuota = {
          deployment: account.deployment,
          fetchedAt: now,
          stale: false,
          ...fetched.level === undefined ? {} : { level: fetched.level },
          limits: fetched.limits,
          ...primary === undefined ? {} : { primary },
        }
      }
    } catch (error) {
      if (signal.aborted) throw error
      await this.deps.handleUpstreamError(account, error)
      this.quotaFetchStartedAt = 0
      refused = true
    }
    if (this.lastQuota === undefined) {
      return { deployment: account.deployment, fetchedAt: now, stale: true, limits: [] }
    }
    return refused ? { ...this.lastQuota, stale: true } : this.lastQuota
  }

  async boosterPack(signal: AbortSignal): Promise<PlanBoosterPackSnapshot | null> {
    let account: ZhipuPlanAccountPayload
    try {
      account = await this.deps.requireAccount()
    } catch {
      return null
    }
    if (account.planKind !== 'individual-coding-plan') return null
    const config = this.deps.getConfig()
    try {
      return await fetchBoosterPack({
        deployment: account.deployment,
        bizOrigin: account.deployment === 'zai' ? config.zaiApiOrigin : config.bigmodelApiOrigin,
        accessToken: account.accessToken,
        ...accountScope(account) === undefined ? {} : { scope: accountScope(account) },
        requestTimeoutMs: config.requestTimeoutMs,
        signal,
      })
    } catch (error) {
      if (signal.aborted) throw error
      await this.deps.handleUpstreamError(account, error)
      this.deps.logger.warn('zhipu-plan: booster pack read unavailable: %s', error)
      return null
    }
  }

  async mcpQuota(signal: AbortSignal): Promise<PlanMcpQuotaSnapshot | null> {
    let account: ZhipuPlanAccountPayload
    try {
      account = await this.deps.requireAccount()
    } catch {
      return null
    }
    const config = this.deps.getConfig()
    try {
      return await fetchMcpQuota({
        deployment: account.deployment,
        zcodeApiOrigin: config.zcodeApiOrigin,
        zcodeJwt: account.zcodeJwt,
        accessToken: account.accessToken,
        ...accountScope(account) === undefined ? {} : { scope: accountScope(account) },
        requestTimeoutMs: config.requestTimeoutMs,
        signal,
      })
    } catch (error) {
      if (signal.aborted) throw error
      await this.deps.handleUpstreamError(account, error)
      this.deps.logger.warn('zhipu-plan: official MCP quota read unavailable: %s', error)
      return null
    }
  }

  async usage(range: PlanUsageRange, timeZone: string, signal: AbortSignal): Promise<PlanUsageReport> {
    const account = await this.deps.requireAccount()
    const config = this.deps.getConfig()
    const scope = accountScope(account)
    const read = {
      deployment: account.deployment,
      planKey: await this.deps.resolvePlanKey(account),
      monitorOrigin: account.deployment === 'zai' ? config.zaiApiOrigin : config.bigmodelApiOrigin,
      ...scope === undefined ? {} : { scope },
      requestTimeoutMs: config.requestTimeoutMs,
      signal,
    }
    const now = Date.now()
    const breakdownRange: PlanUsageRange = range === 'all' ? '30d' : range
    const breakdownWindows = usageWindows(breakdownRange, timeZone, now, USAGE_CHUNK_DAYS)
    const creditWindows = usageWindows(breakdownRange, timeZone, now, CREDIT_CHUNK_DAYS)
    const activityWindow = usageWindows(range, timeZone, now, ACTIVITY_CHUNK_DAYS)[0]
      ?? usageWindow(range, timeZone, now)
    const warn = (family: string) => (error: unknown): void => {
      this.deps.logger.warn('zhipu-plan: usage family %s unavailable: %s', family, error)
    }
    let activity: PlanActivitySummary
    try {
      activity = await fetchActivity(read, activityWindow)
    } catch (error) {
      if (signal.aborted) throw error
      await this.deps.handleUpstreamError(account, error)
      throw zhipuPlanError('zhipu-plan/network', 'the plan monitor could not be reached', { cause: error })
    }
    const bestEffort = async <T>(family: string, windows: readonly string[], readWindow: (window: string) => Promise<T>) =>
      readBestEffort(windows, readWindow, signal, warn(family))
    const [modelParts, toolParts, decodeParts] = await Promise.all([
      bestEffort('models', breakdownWindows, window => fetchModelUsage(read, window, read)),
      bestEffort('tools', breakdownWindows, window => fetchToolUsage(read, window, read)),
      bestEffort('decodeSpeed', breakdownWindows, window => fetchDecodeSpeed(read, window, read)),
    ])
    const [credits, subscriptions] = await Promise.all([
      fetchCreditSummary(read, creditWindows[0] ?? activityWindow).catch((error: unknown): PlanCreditSummary => {
        if (signal.aborted) throw error
        warn('credits')(error)
        return {}
      }),
      fetchSubscriptionList(read, account.accessToken).catch(async (error: unknown): Promise<readonly PlanSubscription[]> => {
        if (signal.aborted) throw error
        await this.deps.handleUpstreamError(account, error)
        warn('subscriptions')(error)
        return []
      }),
    ])
    return {
      deployment: account.deployment,
      range,
      fetchedAt: Date.now(),
      models: mergeModelUsage(modelParts),
      tools: mergeToolUsage(toolParts),
      activity,
      credits,
      decodeSpeed: mergeDecodeSpeed(decodeParts),
      subscriptions,
    }
  }

  async resetStatus(signal: AbortSignal): Promise<PlanResetStatus> {
    const account = await this.deps.requireAccount()
    try {
      return await fetchResetStatus(this.resetRead(account, signal))
    } catch (error) {
      if (signal.aborted) throw error
      await this.deps.handleUpstreamError(account, error)
      throw zhipuPlanError('zhipu-plan/network', 'the reset service could not be reached', { cause: error })
    }
  }

  async useReset(kind: PlanResetKind, idempotencyKey: string, signal: AbortSignal): Promise<void> {
    const account = await this.deps.requireAccount()
    try {
      await useReset(this.resetRead(account, signal), kind, idempotencyKey)
    } catch (error) {
      if (signal.aborted) throw error
      await this.deps.handleUpstreamError(account, error)
      throw zhipuPlanError('zhipu-plan/rejected', 'the reset service refused the reset', { reason: 'reset-refused', cause: error })
    }
  }

  async requestResetOpportunity(idempotencyKey: string, signal: AbortSignal): Promise<PlanResetClaim> {
    const account = await this.deps.requireAccount()
    try {
      return await requestResetOpportunity(this.resetRead(account, signal), idempotencyKey)
    } catch (error) {
      if (signal.aborted) throw error
      await this.deps.handleUpstreamError(account, error)
      throw zhipuPlanError('zhipu-plan/rejected', 'the reset service refused the request', { reason: 'reset-refused', cause: error })
    }
  }

  async markResetHistoryRead(signal: AbortSignal): Promise<void> {
    const account = await this.deps.requireAccount()
    try {
      await markResetHistoryRead(this.resetRead(account, signal))
    } catch (error) {
      if (signal.aborted) throw error
      await this.deps.handleUpstreamError(account, error)
      throw zhipuPlanError('zhipu-plan/rejected', 'the reset service refused the request', { reason: 'reset-refused', cause: error })
    }
  }

  private resetRead(account: ZhipuPlanAccountPayload, signal: AbortSignal): ResetReadInput {
    const config = this.deps.getConfig()
    const scope = accountScope(account)
    return {
      zcodeApiOrigin: config.zcodeApiOrigin,
      zcodeJwt: account.zcodeJwt,
      accessToken: account.accessToken,
      ...scope === undefined ? {} : { scope },
      requestTimeoutMs: config.requestTimeoutMs,
      signal,
    }
  }
}
