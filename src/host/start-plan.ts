/**
 * Start Plan quota balance client targeting ZCode v4.0+'s
 * `GET {zcodeApiOrigin}/api/v1/zcode-plan/billing/balance` endpoint.
 *
 * Parses `plans` and `balances` into standard `PlanStartBalanceBucket`
 * records attached to `PlanQuotaSnapshot.startPlan`, and projects the leading
 * bucket into `PlanQuotaSnapshot.primary` so both Settings and the Composer
 * quota indicator share one unified bucket contract.
 *
 * @module dsh-zhipu-plan/host/start-plan
 */

import { UpstreamResponseError } from './token-health.ts'
import type { PlanQuotaLimit, PlanStartBalanceBucket, PlanStartPlanQuota } from './types.ts'

export interface FetchStartPlanInput {
  readonly zcodeApiOrigin: string
  readonly zcodeAppVersion: string
  readonly zcodeJwt: string
  readonly requestTimeoutMs: number
  readonly signal?: AbortSignal
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function readString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined
}

function readNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : undefined
  }
  return undefined
}

function normalizeEpochMs(value: unknown): number | undefined {
  const numeric = readNumber(value)
  if (numeric !== undefined) return numeric < 1e12 ? numeric * 1_000 : numeric
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Date.parse(value)
    return Number.isNaN(parsed) ? undefined : parsed
  }
  return undefined
}

function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value * 100) / 100))
}

function parseBucket(raw: unknown, index: number): PlanStartBalanceBucket | undefined {
  if (!isRecord(raw)) return undefined
  const meter = readString(raw['meter'] ?? raw['unit'] ?? raw['currency'] ?? raw['code'])
  const bucketId = readString(raw['bucketId'] ?? raw['id'] ?? raw['balanceId']) ?? meter ?? `bucket-${String(index + 1)}`
  const showName = readString(raw['showName'] ?? raw['name'] ?? raw['title'] ?? raw['label']) ?? meter ?? bucketId
  const totalUnits = readNumber(raw['totalUnits'] ?? raw['total'] ?? raw['amount'] ?? raw['quota'])
  const remainingUnits = readNumber(raw['remainingUnits'] ?? raw['remaining'] ?? raw['available'] ?? raw['balance'])
  const rawUsed = readNumber(raw['usedUnits'] ?? raw['used'])
  const usedUnits = rawUsed !== undefined
    ? rawUsed
    : (totalUnits !== undefined && remainingUnits !== undefined ? Math.max(0, totalUnits - remainingUnits) : undefined)

  const explicitSpent = readNumber(raw['percentage'] ?? raw['spentPercentage'] ?? raw['usedPercentage'])
  const explicitRemainingPct = readNumber(raw['remainingPercentage'])
  let percentage: number | undefined
  if (explicitSpent !== undefined) {
    percentage = clampPercent(explicitSpent)
  } else if (explicitRemainingPct !== undefined) {
    percentage = clampPercent(100 - explicitRemainingPct)
  } else if (totalUnits !== undefined && totalUnits > 0 && remainingUnits !== undefined) {
    percentage = clampPercent((1 - remainingUnits / totalUnits) * 100)
  } else if (totalUnits !== undefined && totalUnits > 0 && usedUnits !== undefined) {
    percentage = clampPercent((usedUnits / totalUnits) * 100)
  }

  const expiresAt = normalizeEpochMs(raw['expiresAt'] ?? raw['expireAt'] ?? raw['expireTime'] ?? raw['endTime'])
  const periodEnd = normalizeEpochMs(raw['periodEnd'] ?? raw['nextResetTime'] ?? raw['resetTime'])

  return {
    bucketId,
    showName,
    ...meter === undefined ? {} : { meter },
    ...totalUnits === undefined ? {} : { totalUnits },
    ...remainingUnits === undefined ? {} : { remainingUnits },
    ...usedUnits === undefined ? {} : { usedUnits },
    ...percentage === undefined ? {} : { percentage },
    ...expiresAt === undefined ? {} : { expiresAt },
    ...periodEnd === undefined ? {} : { periodEnd },
  }
}

/** Parse `{ plans, balances }` payload from `/api/v1/zcode-plan/billing/balance`. */
export function parseStartPlanBalancePayload(data: unknown): PlanStartPlanQuota {
  if (!isRecord(data)) return { buckets: [] }
  const plans = Array.isArray(data['plans']) ? data['plans'].filter(isRecord) : []
  const activePlan = plans.find(p => p['active'] === true || p['status'] === 'ACTIVE' || p['status'] === 'VALID') ?? plans[0]
  const planName = activePlan === undefined
    ? undefined
    : readString(activePlan['planName'] ?? activePlan['name'] ?? activePlan['showName'] ?? activePlan['productName'])
  const status = activePlan === undefined ? undefined : readString(activePlan['status'])

  const rawBalances = Array.isArray(data['balances'])
    ? data['balances']
    : Array.isArray(activePlan?.['balances'])
      ? (activePlan['balances'] as unknown[])
      : []

  const buckets = rawBalances.flatMap((entry, index) => {
    const parsed = parseBucket(entry, index)
    return parsed === undefined ? [] : [parsed]
  })

  return {
    ...planName === undefined ? {} : { planName },
    ...status === undefined ? {} : { status },
    buckets,
  }
}

/** Project one Start Plan balance bucket onto a standard `PlanQuotaLimit` summary. */
export function startBucketToPrimaryLimit(bucket: PlanStartBalanceBucket): PlanQuotaLimit {
  const nextResetTime = bucket.periodEnd ?? bucket.expiresAt
  return {
    type: bucket.meter ?? bucket.bucketId,
    ...bucket.totalUnits === undefined ? {} : { usage: bucket.totalUnits },
    ...bucket.usedUnits === undefined ? {} : { currentValue: bucket.usedUnits },
    ...bucket.remainingUnits === undefined ? {} : { remaining: bucket.remainingUnits },
    ...bucket.percentage === undefined ? {} : { percentage: bucket.percentage },
    ...nextResetTime === undefined ? {} : { nextResetTime },
  }
}

/** Fetch Start Plan balances from ZCode v4.0+ billing endpoint. */
export async function fetchStartPlanBalance(input: FetchStartPlanInput): Promise<{
  readonly startPlan: PlanStartPlanQuota
  readonly primary?: PlanQuotaLimit
}> {
  const timeout = AbortSignal.timeout(input.requestTimeoutMs)
  const composed = input.signal === undefined ? timeout : AbortSignal.any([input.signal, timeout])
  const origin = input.zcodeApiOrigin.replace(/\/+$/u, '')
  const url = `${origin}/api/v1/zcode-plan/billing/balance?app_version=${encodeURIComponent(input.zcodeAppVersion)}`
  const auth = /^Bearer\s/i.test(input.zcodeJwt) ? input.zcodeJwt : `Bearer ${input.zcodeJwt}`

  const response = await fetch(url, {
    headers: { Authorization: auth },
    signal: composed,
  })
  const text = await response.text()
  if (!response.ok) {
    throw new UpstreamResponseError(
      `Start Plan balance request failed (HTTP ${String(response.status)})`,
      response.status,
      text,
    )
  }
  if (text.trim() === '') {
    throw new UpstreamResponseError('Start Plan balance response was empty', response.status, text)
  }
  const envelope = JSON.parse(text) as { readonly code?: unknown; readonly success?: unknown; readonly msg?: unknown; readonly message?: unknown; readonly data?: unknown }
  const code = typeof envelope.code === 'number' ? envelope.code : undefined
  if (envelope.success === false || (code !== undefined && code !== 0 && code !== 200)) {
    const msg = readString(envelope.message ?? envelope.msg) ?? `code ${String(code ?? 'error')}`
    throw new UpstreamResponseError(`Start Plan balance rejected (${msg})`, response.status, text, code)
  }
  const startPlan = parseStartPlanBalancePayload(envelope.data)
  const firstBucket = startPlan.buckets[0]
  return {
    startPlan,
    ...firstBucket === undefined ? {} : { primary: startBucketToPrimaryLimit(firstBucket) },
  }
}
