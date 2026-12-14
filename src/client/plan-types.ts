/**
 * Browser-facing re-exports of the shared wire DTO contracts from
 * `src/shared/wire-types.ts`, plus the browser aliases existing components
 * import. Nothing here duplicates field definitions across host and client.
 *
 * @module dsh-zhipu-plan/client/plan-types
 */

export type {
  ZhipuPlanDeployment,
  ZhipuPlanKind,
  ZhipuPlanAccountView,
  ZhipuPlanAccountView as PlanAccount,
  ZhipuPlanLoginState,
  ZhipuPlanLoginState as PlanLoginState,
  ZhipuPlanStatus,
  PlanQuotaLimitUsageDetail,
  PlanQuotaLimit,
  PlanStartBalanceBucket,
  PlanStartPlanQuota,
  PlanQuotaSnapshot,
  PlanQuotaSnapshot as PlanQuota,
  PlanBoosterPackBucket,
  PlanBoosterPackProduct,
  PlanBoosterPackSnapshot,
  PlanMcpQuotaItem,
  PlanMcpQuotaSnapshot,
  PlanUsageRange,
  PlanModelShare,
  PlanModelUsage,
  PlanToolShare,
  PlanToolUsage,
  PlanActivityDay,
  PlanActivitySummary,
  PlanCreditSummary,
  PlanDecodeSpeed,
  PlanSubscription,
  PlanUsageReport,
  PlanResetKind,
  PlanResetOpportunity,
  PlanResetStatus,
  PlanResetClaim,
  ZhipuBackendSettings,
  ZhipuBackendSettings as PlanBackendSettings,
  McpToolLoadingMode,
  ZhipuMcpServerId,
  ZhipuConnectorReadiness,
  ZhipuMcpServerState,
  ZhipuConnectorServerStatus,
  ZhipuConnectorStatus,
  PlanBackendSettingKey,
  PlanBackendSettingsSnapshot,
} from '../shared/wire-types.ts'

export { PLAN_USAGE_RANGES } from '../shared/wire-types.ts'
