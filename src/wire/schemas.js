/**
 * Single source of truth for the `zhipuPlan` Remote namespace's Zod schemas and
 * Typert invocation descriptors, shared between `src/wire/typert-host.js` and
 * `src/wire/typert-remote-client.js`.
 *
 * @module dsh-zhipu-plan/wire/schemas
 */

import { z } from 'zod'

/** Cache a lazy schema factory once built so descriptor `codec.create()` stays cheap. */
function cached(factory) {
  let value
  return () => (value ??= factory())
}

export const deploymentSchema = cached(() => z.union([z.literal('bigmodel'), z.literal('zai')]))

export const planKindSchema = cached(() =>
  z.union([z.literal('individual-coding-plan'), z.literal('team-coding-plan'), z.literal('start-plan')]),
)

export const acceptedResultSchema = cached(() =>
  z.object({
    accepted: z.literal(true),
  }),
)

export const voidResultSchema = cached(() => z.void())

export const loginStateResultSchema = cached(() =>
  z.union([
    z.object({ state: z.literal('idle').readonly() }),
    z.object({ state: z.literal('waiting').readonly(), authorizeUrl: z.string().readonly().optional() }),
    z.object({ state: z.literal('failed').readonly(), message: z.string().readonly() }),
    z.object({ state: z.literal('signed-in').readonly() }),
  ]),
)

export const quotaLimitSchema = cached(() =>
  z.object({
    type: z.string().readonly(),
    unit: z.number().readonly().optional(),
    number: z.number().readonly().optional(),
    usage: z.number().readonly().optional(),
    currentValue: z.number().readonly().optional(),
    remaining: z.number().readonly().optional(),
    percentage: z.number().readonly().optional(),
    nextResetTime: z.number().readonly().optional(),
    usageDetails: z
      .array(
        z.object({
          modelCode: z.string().readonly().optional(),
          displayName: z.string().readonly().optional(),
          usage: z.number().readonly().optional(),
        }),
      )
      .readonly()
      .optional(),
  }),
)

export const startBalanceBucketSchema = cached(() =>
  z.object({
    bucketId: z.string().readonly(),
    showName: z.string().readonly(),
    meter: z.string().readonly().optional(),
    totalUnits: z.number().readonly().optional(),
    remainingUnits: z.number().readonly().optional(),
    usedUnits: z.number().readonly().optional(),
    percentage: z.number().readonly().optional(),
    expiresAt: z.number().readonly().optional(),
    periodEnd: z.number().readonly().optional(),
  }),
)

export const startPlanQuotaSchema = cached(() =>
  z.object({
    planName: z.string().readonly().optional(),
    status: z.string().readonly().optional(),
    buckets: z.array(startBalanceBucketSchema()).readonly(),
  }),
)

export const quotaResultSchema = cached(() =>
  z.object({
    deployment: deploymentSchema().readonly(),
    fetchedAt: z.number().readonly(),
    stale: z.boolean().readonly(),
    level: z.string().readonly().optional(),
    limits: z.array(quotaLimitSchema()).readonly(),
    primary: quotaLimitSchema().readonly().optional(),
    startPlan: startPlanQuotaSchema().readonly().optional(),
  }),
)

export const boosterPackBucketSchema = cached(() =>
  z.object({
    id: z.string().readonly().optional(),
    name: z.string().readonly().optional(),
    remaining: z.number().readonly().optional(),
    total: z.number().readonly().optional(),
    used: z.number().readonly().optional(),
    remainingPercentage: z.number().readonly().optional(),
    expiresAt: z.number().readonly().optional(),
    status: z.string().readonly().optional(),
  }),
)

export const boosterPackProductSchema = cached(() =>
  z.object({
    id: z.string().readonly(),
    name: z.string().readonly(),
    status: z.string().readonly().optional(),
    description: z.string().readonly().optional(),
  }),
)

export const boosterPackResultSchema = cached(() =>
  z.union([
    z.null(),
    z.object({
      deployment: deploymentSchema().readonly(),
      fetchedAt: z.number().readonly(),
      available: z.boolean().readonly(),
      remaining: z.number().readonly().optional(),
      total: z.number().readonly().optional(),
      used: z.number().readonly().optional(),
      remainingPercentage: z.number().readonly().optional(),
      expiresAt: z.number().readonly().optional(),
      status: z.string().readonly().optional(),
      packs: z.array(boosterPackBucketSchema()).readonly(),
      products: z.array(boosterPackProductSchema()).readonly(),
    }),
  ]),
)

export const mcpQuotaItemSchema = cached(() =>
  z.object({
    name: z.string().readonly(),
    used: z.number().readonly().optional(),
    total: z.number().readonly().optional(),
    remaining: z.number().readonly().optional(),
  }),
)

export const mcpQuotaResultSchema = cached(() =>
  z.union([
    z.null(),
    z.object({
      deployment: deploymentSchema().readonly(),
      fetchedAt: z.number().readonly(),
      total: z.number().readonly().optional(),
      used: z.number().readonly().optional(),
      remaining: z.number().readonly().optional(),
      remainingPercentage: z.number().readonly().optional(),
      nextResetTime: z.number().readonly().optional(),
      items: z.array(mcpQuotaItemSchema()).readonly(),
    }),
  ]),
)

export const idempotencyKeySchema = cached(() => z.string())

export const resetClaimResultSchema = cached(() =>
  z.union([
    z.object({ granted: z.literal(true).readonly() }),
    z.object({ granted: z.literal(false).readonly(), nextTryAt: z.number().readonly() }),
  ]),
)

export const resetOpportunitySchema = cached(() =>
  z.object({
    expireAt: z.number().readonly(),
  }),
)

export const resetStatusResultSchema = cached(() =>
  z.object({
    fiveHour: z.array(resetOpportunitySchema()).readonly(),
    week: z.array(resetOpportunitySchema()).readonly(),
    fiveHourUsedAt: z.number().readonly().optional(),
    weekUsedAt: z.number().readonly().optional(),
    hasUnreadHistory: z.boolean().readonly(),
  }),
)

export const accountViewSchema = cached(() =>
  z.object({
    deployment: deploymentSchema().readonly(),
    planKind: planKindSchema().readonly(),
    accountId: z.string().readonly(),
    accountLabel: z.string().readonly(),
    organizationId: z.string().readonly().optional(),
    projectId: z.string().readonly().optional(),
    organizationName: z.string().readonly().optional(),
    projectName: z.string().readonly().optional(),
    accessTokenExpiresAt: z.number().readonly().optional(),
    jwtExpiresAt: z.number().readonly().optional(),
    jwtExpired: z.boolean().readonly(),
  }),
)

export const statusResultSchema = cached(() =>
  z.union([
    z.object({ state: z.literal('signed-out').readonly() }),
    z.object({ state: z.literal('signed-in').readonly(), account: accountViewSchema().readonly() }),
    z.object({ state: z.literal('expired').readonly(), account: accountViewSchema().readonly() }),
  ]),
)

export const usageRangeSchema = cached(() => z.union([z.literal('7d'), z.literal('30d'), z.literal('all')]))

export const timeZoneSchema = cached(() => z.string())

export const usageResultSchema = cached(() =>
  z.object({
    deployment: deploymentSchema().readonly(),
    range: usageRangeSchema().readonly(),
    fetchedAt: z.number().readonly(),
    models: z
      .object({
        days: z.array(z.string()).readonly(),
        calls: z.number().readonly(),
        tokens: z.number().readonly(),
        models: z
          .array(
            z.object({
              model: z.string().readonly(),
              tokens: z.number().readonly(),
            }),
          )
          .readonly(),
      })
      .readonly(),
    tools: z
      .object({
        searches: z.number().readonly(),
        webReads: z.number().readonly(),
        zreads: z.number().readonly(),
        tools: z
          .array(
            z.object({
              tool: z.string().readonly(),
              calls: z.number().readonly(),
            }),
          )
          .readonly(),
      })
      .readonly(),
    activity: z
      .object({
        days: z
          .array(
            z.object({
              date: z.string().readonly(),
              tokens: z.number().readonly(),
              mcpCalls: z.number().readonly(),
            }),
          )
          .readonly(),
        totalTokens: z.number().readonly(),
        peakDayTokens: z.number().readonly(),
        peakDay: z.string().readonly().optional(),
        totalUsageMs: z.number().readonly(),
        currentStreakDays: z.number().readonly(),
        longestStreakDays: z.number().readonly(),
      })
      .readonly(),
    credits: z
      .object({
        cacheHitRate: z.number().readonly().optional(),
        offPeakRate: z.number().readonly().optional(),
        totalCredits: z.number().readonly().optional(),
      })
      .readonly(),
    decodeSpeed: z
      .object({
        days: z.array(z.string()).readonly(),
        proMax: z.array(z.number()).readonly(),
        lite: z.array(z.number()).readonly(),
      })
      .readonly(),
    subscriptions: z
      .array(
        z.object({
          productName: z.string().readonly(),
          status: z.string().readonly(),
          inCurrentPeriod: z.boolean().readonly(),
          autoRenew: z.boolean().readonly(),
          renewTime: z.string().readonly().optional(),
          billingCycle: z.string().readonly().optional(),
          validRange: z.string().readonly().optional(),
          period: z.number().readonly().optional(),
        }),
      )
      .readonly(),
  }),
)

export const resetKindSchema = cached(() => z.union([z.literal('five_hour'), z.literal('week')]))

export const mcpToolLoadingSchema = cached(() => z.union([z.literal('on-demand'), z.literal('eager')]))

export const mcpServerIdSchema = cached(() =>
  z.union([z.literal('zhipu-web-search'), z.literal('zhipu-web-reader'), z.literal('zhipu-zread')]),
)

export const connectorReadinessSchema = cached(() =>
  z.union([
    z.literal('ready'),
    z.literal('signed-out'),
    z.literal('expired'),
    z.literal('missing-credential'),
    z.literal('manager-unavailable'),
  ]),
)

export const mcpServerStateSchema = cached(() =>
  z.union([
    z.literal('disabled'),
    z.literal('inactive'),
    z.literal('connecting'),
    z.literal('connected'),
    z.literal('failed'),
    z.literal('awaiting-credential'),
    z.literal('awaiting-oauth'),
    z.literal('unavailable'),
  ]),
)

export const connectorServerStatusSchema = cached(() =>
  z.object({
    id: mcpServerIdSchema().readonly(),
    settingKey: z.union([z.literal('search'), z.literal('reader'), z.literal('zread')]).readonly(),
    enabled: z.boolean().readonly(),
    registered: z.boolean().readonly(),
    toolLoading: mcpToolLoadingSchema().readonly(),
    state: mcpServerStateSchema().readonly(),
    message: z.string().readonly().optional(),
  }),
)

export const connectorStatusResultSchema = cached(() =>
  z.object({
    readiness: connectorReadinessSchema().readonly(),
    deployment: deploymentSchema().readonly().optional(),
    managerAvailable: z.boolean().readonly(),
    toolLoading: mcpToolLoadingSchema().readonly(),
    servers: z.array(connectorServerStatusSchema()).readonly(),
  }),
)

function strictCodec(typeSymbol, create) {
  return { mode: 'strict', typeSymbol, create }
}

function param(name, typeSymbol, create) {
  return { name, wire: name, source: 'json', codec: strictCodec(typeSymbol, create) }
}

function directMethod(method, { parameters = [], cancellable = false, resultType, resultSchema, sourceLocation }) {
  const entry = {
    id: `dsh-zhipu-plan#zhipuPlan/${method}`,
    service: 'zhipuPlan',
    namespace: 'zhipuPlan',
    method,
    invocation: { kind: 'direct' },
    parameters,
  }
  if (cancellable) entry.cancellation = { parameter: 'signal' }
  entry.result = strictCodec(resultType, resultSchema)
  if (sourceLocation) entry.sourceLocation = sourceLocation
  return entry
}

export const ZHIPU_PLAN_INVOCATIONS = [
  directMethod('beginLogin', {
    parameters: [
      param('deployment', 'dsh-zhipu-plan/types#ZhipuPlanDeployment', deploymentSchema),
      param('planKind', 'dsh-zhipu-plan/types#ZhipuPlanKind', planKindSchema),
    ],
    cancellable: true,
    resultType: 'dsh-zhipu-plan#zhipuPlan/beginLogin:result',
    resultSchema: acceptedResultSchema,
    sourceLocation: { file: 'src/host/service.ts', line: 473, column: 9 },
  }),
  directMethod('boosterPack', {
    cancellable: true,
    resultType: 'dsh-zhipu-plan/types#PlanBoosterPackSnapshot',
    resultSchema: boosterPackResultSchema,
    sourceLocation: { file: 'src/host/service.ts', line: 190, column: 9 },
  }),
  directMethod('cancelLogin', {
    resultType: 'dsh-zhipu-plan#zhipuPlan/cancelLogin:result',
    resultSchema: voidResultSchema,
    sourceLocation: { file: 'src/host/service.ts', line: 513, column: 3 },
  }),
  directMethod('connectorStatus', {
    resultType: 'dsh-zhipu-plan/types#ZhipuConnectorStatus',
    resultSchema: connectorStatusResultSchema,
    sourceLocation: { file: 'src/host/service.ts', line: 175, column: 9 },
  }),
  directMethod('loginState', {
    resultType: 'dsh-zhipu-plan/types#ZhipuPlanLoginState',
    resultSchema: loginStateResultSchema,
    sourceLocation: { file: 'src/host/service.ts', line: 504, column: 3 },
  }),
  directMethod('logout', {
    resultType: 'dsh-zhipu-plan#zhipuPlan/logout:result',
    resultSchema: voidResultSchema,
    sourceLocation: { file: 'src/host/service.ts', line: 521, column: 9 },
  }),
  directMethod('markResetHistoryRead', {
    cancellable: true,
    resultType: 'dsh-zhipu-plan#zhipuPlan/markResetHistoryRead:result',
    resultSchema: voidResultSchema,
    sourceLocation: { file: 'src/host/service.ts', line: 405, column: 9 },
  }),
  directMethod('mcpQuota', {
    cancellable: true,
    resultType: 'dsh-zhipu-plan/types#PlanMcpQuotaSnapshot',
    resultSchema: mcpQuotaResultSchema,
    sourceLocation: { file: 'src/host/service.ts', line: 195, column: 9 },
  }),
  directMethod('quota', {
    cancellable: true,
    resultType: 'dsh-zhipu-plan/types#PlanQuotaSnapshot',
    resultSchema: quotaResultSchema,
    sourceLocation: { file: 'src/host/service.ts', line: 244, column: 9 },
  }),
  directMethod('refreshCredential', {
    resultType: 'dsh-zhipu-plan#zhipuPlan/refreshCredential:result',
    resultSchema: acceptedResultSchema,
    sourceLocation: { file: 'src/host/service.ts', line: 452, column: 9 },
  }),
  directMethod('requestResetOpportunity', {
    parameters: [
      param('idempotencyKey', 'dsh-zhipu-plan#zhipuPlan/requestResetOpportunity:idempotencyKey', idempotencyKeySchema),
    ],
    cancellable: true,
    resultType: 'dsh-zhipu-plan#zhipuPlan/requestResetOpportunity:result',
    resultSchema: resetClaimResultSchema,
    sourceLocation: { file: 'src/host/service.ts', line: 382, column: 9 },
  }),
  directMethod('resetStatus', {
    cancellable: true,
    resultType: 'dsh-zhipu-plan/types#PlanResetStatus',
    resultSchema: resetStatusResultSchema,
    sourceLocation: { file: 'src/host/service.ts', line: 339, column: 9 },
  }),
  directMethod('status', {
    resultType: 'dsh-zhipu-plan/types#ZhipuPlanStatus',
    resultSchema: statusResultSchema,
    sourceLocation: { file: 'src/host/service.ts', line: 228, column: 9 },
  }),
  directMethod('usage', {
    parameters: [
      param('range', 'dsh-zhipu-plan/types#PlanUsageRange', usageRangeSchema),
      param('timeZone', 'dsh-zhipu-plan#zhipuPlan/usage:timeZone', timeZoneSchema),
    ],
    cancellable: true,
    resultType: 'dsh-zhipu-plan/types#PlanUsageReport',
    resultSchema: usageResultSchema,
    sourceLocation: { file: 'src/host/service.ts', line: 300, column: 9 },
  }),
  directMethod('useReset', {
    parameters: [
      param('kind', 'dsh-zhipu-plan/types#PlanResetKind', resetKindSchema),
      param('idempotencyKey', 'dsh-zhipu-plan#zhipuPlan/useReset:idempotencyKey', idempotencyKeySchema),
    ],
    cancellable: true,
    resultType: 'dsh-zhipu-plan#zhipuPlan/useReset:result',
    resultSchema: voidResultSchema,
    sourceLocation: { file: 'src/host/service.ts', line: 361, column: 9 },
  }),
]
