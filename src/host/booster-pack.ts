/**
 * Personal Coding Plan Booster Pack balance and product catalog client.
 *
 * Queries `{bizOrigin}/api/biz/boosterPack/usage/remaining` and
 * `{bizOrigin}/api/biz/boosterPack/products` in parallel using the account's
 * business `accessToken` and deployment-specific origin (`bigmodelApiOrigin` /
 * `zaiApiOrigin`). Non-blocking by contract: returns `available: false` or throws
 * typed upstream errors for token-health inspection.
 *
 * @module dsh-zhipu-plan/host/booster-pack
 */

import { scopeHeaders } from './quota.ts'
import { UpstreamResponseError } from './token-health.ts'
import type {
  PlanBoosterPackBucket,
  PlanBoosterPackProduct,
  PlanBoosterPackSnapshot,
  ZhipuPlanDeployment,
} from './types.ts'

export interface FetchBoosterPackInput {
  readonly deployment: ZhipuPlanDeployment
  readonly bizOrigin: string
  readonly accessToken: string
  readonly scope?: { readonly organizationId: string; readonly projectId: string }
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
  const num = readNumber(value)
  if (num !== undefined) return num < 1e12 ? num * 1_000 : num
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Date.parse(value)
    return Number.isNaN(parsed) ? undefined : parsed
  }
  return undefined
}

function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value * 100) / 100))
}

function parseEnvelope(status: number, text: string, label: string): unknown {
  if (status < 200 || status >= 300) {
    throw new UpstreamResponseError(`boosterPack ${label} failed (HTTP ${String(status)})`, status, text)
  }
  if (text.trim() === '') {
    throw new UpstreamResponseError(`boosterPack ${label} returned an empty response`, status, text)
  }
  const envelope = JSON.parse(text) as { readonly success?: unknown; readonly code?: unknown; readonly msg?: unknown; readonly data?: unknown }
  const code = typeof envelope.code === 'number' ? envelope.code : undefined
  if (envelope.success === false || (code !== undefined && code !== 0 && code !== 200)) {
    throw new UpstreamResponseError(
      `boosterPack ${label} rejected (${readString(envelope.msg) ?? String(code ?? 'error')})`,
      status,
      text,
      code,
    )
  }
  return envelope.data
}

function parsePackBucket(entry: unknown): PlanBoosterPackBucket | undefined {
  if (!isRecord(entry)) return undefined
  const id = readString(entry['id'] ?? entry['packId'] ?? entry['orderId'])
  const name = readString(entry['name'] ?? entry['productName'] ?? entry['title'])
  const total = readNumber(entry['total'] ?? entry['totalAmount'] ?? entry['totalQuota'] ?? entry['amount'])
  const remaining = readNumber(entry['remaining'] ?? entry['remainingAmount'] ?? entry['available'] ?? entry['balance'])
  const rawUsed = readNumber(entry['used'] ?? entry['usedAmount'] ?? entry['consumed'])
  const used = rawUsed ?? (total !== undefined && remaining !== undefined ? Math.max(0, total - remaining) : undefined)
  const explicitRemaining = readNumber(entry['remainingPercentage'] ?? entry['remainPercent'])
  const explicitSpent = readNumber(entry['percentage'] ?? entry['usedPercentage'])
  const remainingPercentage = explicitRemaining !== undefined
    ? clampPercent(explicitRemaining)
    : explicitSpent !== undefined
      ? clampPercent(100 - explicitSpent)
      : (total !== undefined && total > 0 && remaining !== undefined
        ? clampPercent((remaining / total) * 100)
        : undefined)
  const expiresAt = normalizeEpochMs(entry['expiresAt'] ?? entry['expireTime'] ?? entry['endTime'])
  const status = readString(entry['status'])
  return {
    ...id === undefined ? {} : { id },
    ...name === undefined ? {} : { name },
    ...remaining === undefined ? {} : { remaining },
    ...total === undefined ? {} : { total },
    ...used === undefined ? {} : { used },
    ...remainingPercentage === undefined ? {} : { remainingPercentage },
    ...expiresAt === undefined ? {} : { expiresAt },
    ...status === undefined ? {} : { status },
  }
}

function parseProducts(data: unknown): readonly PlanBoosterPackProduct[] {
  const list = Array.isArray(data)
    ? data
    : (isRecord(data) && Array.isArray(data['products']) ? data['products']
      : (isRecord(data) && Array.isArray(data['list']) ? data['list'] : []))
  return list.flatMap((item): PlanBoosterPackProduct[] => {
    if (!isRecord(item)) return []
    const id = readString(item['id'] ?? item['productId'] ?? item['skuId'])
    const name = readString(item['name'] ?? item['productName'] ?? item['title'])
    if (id === undefined || name === undefined) return []
    const status = readString(item['status'])
    const description = readString(item['description'] ?? item['desc'])
    return [{
      id,
      name,
      ...status === undefined ? {} : { status },
      ...description === undefined ? {} : { description },
    }]
  })
}

/** Combine remaining balance payload and product list into a normalized snapshot. */
export function parseBoosterPackData(
  deployment: ZhipuPlanDeployment,
  remainingData: unknown,
  productsData: unknown,
  fetchedAt = Date.now(),
): PlanBoosterPackSnapshot {
  const products = parseProducts(productsData)
  const rawPacks = Array.isArray(remainingData)
    ? remainingData
    : (isRecord(remainingData) && Array.isArray(remainingData['packs']) ? remainingData['packs']
      : (isRecord(remainingData) && Array.isArray(remainingData['list']) ? remainingData['list']
        : (isRecord(remainingData) && Array.isArray(remainingData['details']) ? remainingData['details'] : [])))
  const packs = rawPacks.flatMap((entry) => {
    const parsed = parsePackBucket(entry)
    return parsed === undefined ? [] : [parsed]
  })

  const rootBucket = isRecord(remainingData) ? parsePackBucket(remainingData) : undefined
  const total = rootBucket?.total ?? (packs.length > 0 ? packs.reduce((sum, p) => sum + (p.total ?? 0), 0) : undefined)
  const remaining = rootBucket?.remaining ?? (packs.length > 0 ? packs.reduce((sum, p) => sum + (p.remaining ?? 0), 0) : undefined)
  const used = rootBucket?.used ?? (packs.length > 0 ? packs.reduce((sum, p) => sum + (p.used ?? 0), 0) : undefined)
  const remainingPercentage = rootBucket?.remainingPercentage
    ?? (total !== undefined && total > 0 && remaining !== undefined ? clampPercent((remaining / total) * 100) : undefined)
  const expiresAt = rootBucket?.expiresAt
    ?? packs.map(p => p.expiresAt).filter((v): v is number => v !== undefined).sort((a, b) => a - b)[0]
  const status = rootBucket?.status ?? packs[0]?.status

  const available = packs.length > 0 || (remaining !== undefined && remaining > 0) || (total !== undefined && total > 0)
  return {
    deployment,
    fetchedAt,
    available,
    ...remaining === undefined ? {} : { remaining },
    ...total === undefined ? {} : { total },
    ...used === undefined ? {} : { used },
    ...remainingPercentage === undefined ? {} : { remainingPercentage },
    ...expiresAt === undefined ? {} : { expiresAt },
    ...status === undefined ? {} : { status },
    packs,
    products,
  }
}

/** Fetch personal booster pack remaining usage and product catalog in parallel. */
export async function fetchBoosterPack(input: FetchBoosterPackInput): Promise<PlanBoosterPackSnapshot> {
  const timeout = AbortSignal.timeout(input.requestTimeoutMs)
  const composed = input.signal === undefined ? timeout : AbortSignal.any([input.signal, timeout])
  const origin = input.bizOrigin.replace(/\/+$/u, '')
  const headers: Record<string, string> = {
    Authorization: input.accessToken,
    ...scopeHeaders(input.scope),
  }
  const [remainingRes, productsRes] = await Promise.all([
    fetch(`${origin}/api/biz/boosterPack/usage/remaining`, { headers, signal: composed }),
    fetch(`${origin}/api/biz/boosterPack/products`, { headers, signal: composed }),
  ])
  const [remainingText, productsText] = await Promise.all([remainingRes.text(), productsRes.text()])
  const remainingData = parseEnvelope(remainingRes.status, remainingText, 'usage/remaining')
  let productsData: unknown = []
  try {
    productsData = parseEnvelope(productsRes.status, productsText, 'products')
  } catch {
    // Products listing failure must not hide valid remaining pack balance.
  }
  return parseBoosterPackData(input.deployment, remainingData, productsData)
}
