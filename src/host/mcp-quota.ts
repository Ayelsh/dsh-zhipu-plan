/**
 * Official ZCode Server MCP quota client querying
 * `GET {zcodeApiOrigin}/api/v1/mcp/usage` with the 5-header contract
 * (`Authorization`, `X-Bigmodel-Authorization`, `Bigmodel-Target-Type`, and
 * optional `Bigmodel-Organization` / `Bigmodel-Project`).
 *
 * @module dsh-zhipu-plan/host/mcp-quota
 */

import { UpstreamResponseError } from './token-health.ts'
import type { PlanMcpQuotaItem, PlanMcpQuotaSnapshot, ZhipuPlanDeployment } from './types.ts'

export interface FetchMcpQuotaInput {
  readonly deployment: ZhipuPlanDeployment
  readonly zcodeApiOrigin: string
  readonly zcodeJwt: string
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

/** Build the 5-header ZCode MCP usage contract. */
export function mcpUsageHeaders(input: Pick<FetchMcpQuotaInput, 'zcodeJwt' | 'accessToken' | 'scope'>): Record<string, string> {
  const scope = input.scope
  return {
    Authorization: /^Bearer\s/i.test(input.zcodeJwt) ? input.zcodeJwt : `Bearer ${input.zcodeJwt}`,
    'X-Bigmodel-Authorization': input.accessToken,
    'Bigmodel-Target-Type': scope === undefined ? 'PERSONAL' : 'TEAM',
    ...scope === undefined ? {} : {
      'Bigmodel-Organization': scope.organizationId,
      'Bigmodel-Project': scope.projectId,
    },
  }
}

export function parseMcpQuotaPayload(
  deployment: ZhipuPlanDeployment,
  data: unknown,
  fetchedAt = Date.now(),
): PlanMcpQuotaSnapshot {
  if (!isRecord(data)) return { deployment, fetchedAt, items: [] }
  const total = readNumber(data['total'] ?? data['limit'] ?? data['quota'] ?? data['totalQuota'])
  const remaining = readNumber(data['remaining'] ?? data['left'] ?? data['remainingQuota'])
  const rawUsed = readNumber(data['used'] ?? data['usage'] ?? data['usedQuota'] ?? data['currentValue'])
  const used = rawUsed ?? (total !== undefined && remaining !== undefined ? Math.max(0, total - remaining) : undefined)
  const resolvedRemaining = remaining ?? (total !== undefined && used !== undefined ? Math.max(0, total - used) : undefined)
  const rawRemainingPct = readNumber(data['remainingPercentage'])
  const rawSpentPct = readNumber(data['percentage'])
  const remainingPercentage = rawRemainingPct !== undefined
    ? Math.max(0, Math.min(100, rawRemainingPct))
    : rawSpentPct !== undefined
      ? Math.max(0, Math.min(100, 100 - rawSpentPct))
      : (total !== undefined && total > 0 && resolvedRemaining !== undefined
        ? Math.max(0, Math.min(100, Math.round((resolvedRemaining / total) * 10000) / 100))
        : undefined)
  const nextResetTime = normalizeEpochMs(data['nextResetTime'] ?? data['resetTime'])

  const rawItems = Array.isArray(data['items'])
    ? data['items']
    : Array.isArray(data['details'])
      ? data['details']
      : Array.isArray(data['tools'])
        ? data['tools']
        : []
  const items: PlanMcpQuotaItem[] = rawItems.flatMap((entry): PlanMcpQuotaItem[] => {
    if (!isRecord(entry)) return []
    const name = readString(entry['name'] ?? entry['displayName'] ?? entry['tool'] ?? entry['modelCode'])
    if (name === undefined) return []
    const iUsed = readNumber(entry['used'] ?? entry['usage'] ?? entry['calls'])
    const iTotal = readNumber(entry['total'] ?? entry['limit'])
    const iRemaining = readNumber(entry['remaining'])
    return [{
      name,
      ...iUsed === undefined ? {} : { used: iUsed },
      ...iTotal === undefined ? {} : { total: iTotal },
      ...iRemaining === undefined ? {} : { remaining: iRemaining },
    }]
  })

  return {
    deployment,
    fetchedAt,
    ...total === undefined ? {} : { total },
    ...used === undefined ? {} : { used },
    ...resolvedRemaining === undefined ? {} : { remaining: resolvedRemaining },
    ...remainingPercentage === undefined ? {} : { remainingPercentage },
    ...nextResetTime === undefined ? {} : { nextResetTime },
    items,
  }
}

/** Query ZCode's official MCP quota endpoint with 5-header auth. */
export async function fetchMcpQuota(input: FetchMcpQuotaInput): Promise<PlanMcpQuotaSnapshot> {
  const timeout = AbortSignal.timeout(input.requestTimeoutMs)
  const composed = input.signal === undefined ? timeout : AbortSignal.any([input.signal, timeout])
  const origin = input.zcodeApiOrigin.replace(/\/+$/u, '')
  const response = await fetch(`${origin}/api/v1/mcp/usage`, {
    headers: mcpUsageHeaders(input),
    signal: composed,
  })
  const text = await response.text()
  if (!response.ok) {
    throw new UpstreamResponseError(`MCP quota failed (HTTP ${String(response.status)})`, response.status, text)
  }
  if (text.trim() === '') {
    throw new UpstreamResponseError('MCP quota returned an empty response', response.status, text)
  }
  const envelope = JSON.parse(text) as { readonly success?: unknown; readonly code?: unknown; readonly msg?: unknown; readonly data?: unknown }
  const code = typeof envelope.code === 'number' ? envelope.code : undefined
  if (envelope.success === false || (code !== undefined && code !== 0 && code !== 200)) {
    throw new UpstreamResponseError(
      `MCP quota rejected (${readString(envelope.msg) ?? String(code ?? 'error')})`,
      response.status,
      text,
      code,
    )
  }
  return parseMcpQuotaPayload(input.deployment, envelope.data)
}
