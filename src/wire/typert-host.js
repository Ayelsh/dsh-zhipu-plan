/**
 * Host Typert manifest built on the shared invocation descriptors and Zod
 * schemas in `./schemas.js`.
 *
 * @module dsh-zhipu-plan/wire/typert-host
 */

import { ZHIPU_PLAN_INVOCATIONS } from './schemas.js'

export const TYPERT = {
  package: 'dsh-zhipu-plan',
  face: 'host',
  schemas: [],
  invocations: ZHIPU_PLAN_INVOCATIONS,
  model: {
    "services": [
      {
        "description": "Zhipu coding-plan account service.",
        "summary": "Zhipu coding-plan account service.",
        "tags": [],
        "jsDoc": "/** Zhipu coding-plan account service. */",
        "key": "zhipuPlan",
        "exportName": "ZhipuPlanService",
        "members": [
          {
            "kind": "method",
            "name": "status",
            "signature": "@Remote async status(): Promise<ZhipuPlanStatus>",
            "summary": "Report the current sign-in state for a configuration surface.",
            "jsDoc": "/**\n * Report the current sign-in state for a configuration surface.\n * @returns `signed-out`, or the redacted account of the stored grant.\n * @throws RemoteError when no credential provider is mounted or the stored record is unreadable.\n */"
          },
          {
            "kind": "method",
            "name": "connectorStatus",
            "signature": "@Remote async connectorStatus(): Promise<ZhipuConnectorStatus>",
            "summary": "Report MCP connector readiness and live status for Zhipu MCP servers.",
            "jsDoc": "/**\n * Report MCP connector readiness and live status for Zhipu MCP servers.\n * @returns readiness summary and per-server connection states.\n */"
          },
          {
            "kind": "method",
            "name": "quota",
            "signature": "@Remote async quota(signal: AbortSignal): Promise<PlanQuotaSnapshot>",
            "summary": "Read the plan quota: the server-side usage figure this plan tab leads with.",
            "jsDoc": "/**\n * Read the plan quota: the server-side usage figure this plan tab leads\n * with. Reads at most once per minimum interval; a refused or failed read\n * answers with the last snapshot (flagged stale) so a deployment hiccup\n * renders as old data, never as \"no plan\".\n * @param signal - the caller's cancellation.\n * @returns the freshest snapshot this service holds.\n * @throws RemoteError `zhipu-plan/not-signed-in` when no account is stored.\n */"
          },
          {
            "kind": "method",
            "name": "boosterPack",
            "signature": "@Remote async boosterPack(signal: AbortSignal): Promise<PlanBoosterPackSnapshot | null>",
            "summary": "Read personal booster pack balance and products, or null when unavailable.",
            "jsDoc": "/**\n * Read personal booster pack balance and products.\n * @param signal - the caller's cancellation.\n * @returns booster pack snapshot or null when not applicable/unavailable.\n */"
          },
          {
            "kind": "method",
            "name": "mcpQuota",
            "signature": "@Remote async mcpQuota(signal: AbortSignal): Promise<PlanMcpQuotaSnapshot | null>",
            "summary": "Read official ZCode Server MCP usage quota, or null when unavailable.",
            "jsDoc": "/**\n * Read official ZCode Server MCP usage quota.\n * @param signal - the caller's cancellation.\n * @returns MCP quota snapshot or null on degradation.\n */"
          },
          {
            "kind": "method",
            "name": "usage",
            "signature": "@Remote async usage(range: PlanUsageRange, timeZone: string, signal: AbortSignal): Promise<PlanUsageReport>",
            "summary": "Read the plan's server-side usage for one window: per-model and per-tool totals, the daily activity series, credit health, decode speed, and the account's subscriptions.",
            "jsDoc": "/**\n * Read the plan's server-side usage for one window: per-model and per-tool\n * totals, the daily activity series, credit health, decode speed, and the\n * account's subscriptions. Every figure comes from the monitor; nothing here\n * is derived locally.\n * @param range - the window the surface chose.\n * @param timeZone - zone the window's day keys are expressed in.\n * @param signal - the caller's cancellation.\n * @returns the window's report.\n * @throws RemoteError `zhipu-plan/not-signed-in` when no account is stored.\n * @throws RemoteError `zhipu-plan/network` when the monitor cannot be reached.\n */"
          },
          {
            "kind": "method",
            "name": "resetStatus",
            "signature": "@Remote async resetStatus(signal: AbortSignal): Promise<PlanResetStatus>",
            "summary": "Read the resets this account holds.",
            "jsDoc": "/**\n * Read the resets this account holds.\n * @param signal - the caller's cancellation.\n * @returns the available resets by kind plus the last one spent.\n * @throws RemoteError `zhipu-plan/not-signed-in` when no account is stored.\n * @throws RemoteError `zhipu-plan/network` when the reset service cannot be reached.\n */"
          },
          {
            "kind": "method",
            "name": "useReset",
            "signature": "@Remote async useReset(kind: PlanResetKind, idempotencyKey: string, signal: AbortSignal): Promise<void>",
            "summary": "Spend one reset of the given kind.",
            "jsDoc": "/**\n * Spend one reset of the given kind. The key makes a retried click idempotent.\n * @param kind - which reset window is being spent.\n * @param idempotencyKey - caller-minted key, at most 64 characters.\n * @param signal - the caller's cancellation.\n * @returns once the service confirms the reset.\n * @throws RemoteError `zhipu-plan/rejected` when the service refuses the reset.\n */"
          },
          {
            "kind": "method",
            "name": "requestResetOpportunity",
            "signature": "@Remote async requestResetOpportunity( idempotencyKey: string, signal: AbortSignal, ): Promise<{ readonly granted: true } | { readonly granted: false; readonly nextTryAt: number }>",
            "summary": "Claim a reset opportunity the service occasionally grants.",
            "jsDoc": "/**\n * Claim a reset opportunity the service occasionally grants.\n * @param idempotencyKey - caller-minted key, at most 64 characters.\n * @param signal - the caller's cancellation.\n * @returns the grant, or the earliest moment worth asking again.\n * @throws RemoteError `zhipu-plan/rejected` when the service throttles or refuses.\n */"
          },
          {
            "kind": "method",
            "name": "markResetHistoryRead",
            "signature": "@Remote async markResetHistoryRead(signal: AbortSignal): Promise<void>",
            "summary": "Mark the reset history as read.",
            "jsDoc": "/**\n * Mark the reset history as read.\n * @param signal - the caller's cancellation.\n * @returns once the service acknowledges.\n * @throws RemoteError `zhipu-plan/rejected` when the service refuses.\n */"
          },
          {
            "kind": "method",
            "name": "refreshCredential",
            "signature": "@Remote('refreshCredential') async refreshCredential(): Promise<{ accepted: true }>",
            "summary": "Re-resolve and store the plan credential for the stored account.",
            "jsDoc": "/**\n * Re-resolve and store the plan credential for the stored account. A login\n * does this itself; a Team deployment re-runs it here because its key is\n * resolved per attempt rather than assumed long-lived.\n * @returns once the credential reference holds a fresh key.\n * @throws RemoteError the plan account's refusal classes.\n */"
          },
          {
            "kind": "method",
            "name": "beginLogin",
            "signature": "@Remote('beginLogin') async beginLogin(deployment: ZhipuPlanDeployment, planKind: ZhipuPlanKind, signal: AbortSignal): Promise<{ accepted: true }>",
            "summary": "Run one sign-in attempt through the authorization seam.",
            "jsDoc": "/**\n * Run one sign-in attempt through the authorization seam.\n * @param deployment - deployment the human authorizes against, chosen on the surface.\n * @param planKind - entitlement the account holds, chosen on the surface.\n * @param signal - the caller's cancellation of the whole attempt.\n * @returns once the attempt has settled; its outcome is in {@link loginState}.\n * @throws RemoteError `zhipu-plan/rejected` when an attempt is already running or no flow is registered.\n */"
          },
          {
            "kind": "method",
            "name": "loginState",
            "signature": "@Remote loginState(): ZhipuPlanLoginState",
            "summary": "What a running sign-in attempt wants the surface to show.",
            "jsDoc": "/**\n * What a running sign-in attempt wants the surface to show.\n * @returns the current login state, retained until the next attempt begins.\n */"
          },
          {
            "kind": "method",
            "name": "cancelLogin",
            "signature": "@Remote cancelLogin(): void",
            "summary": "Withdraw a running sign-in attempt.",
            "jsDoc": "/**\n * Withdraw a running sign-in attempt.\n * @returns once the seam has been asked to cancel; the outcome is in {@link loginState}.\n */"
          },
          {
            "kind": "method",
            "name": "logout",
            "signature": "@Remote async logout(): Promise<void>",
            "summary": "Sign out: delete the stored account and every derived fact with it.",
            "jsDoc": "/**\n * Sign out: delete the stored account and every derived fact with it.\n */"
          },
          {
            "kind": "method",
            "name": "account",
            "signature": "async account(): Promise<ZhipuPlanAccountPayload | undefined>",
            "summary": "Read the stored account payload.",
            "jsDoc": "/**\n * Read the stored account payload.\n * @returns the account, or undefined when no record is stored.\n * @throws RemoteError when the record does not parse.\n */"
          }
        ],
        "types": [
          {
            "name": "PlanActivityDay",
            "declaration": "export interface PlanActivityDay {\n    readonly date: string;\n    readonly tokens: number;\n    readonly mcpCalls: number;\n}"
          },
          {
            "name": "PlanActivitySummary",
            "declaration": "export interface PlanActivitySummary {\n    readonly days: readonly PlanActivityDay[];\n    readonly totalTokens: number;\n    readonly peakDayTokens: number;\n    readonly peakDay?: string;\n    readonly totalUsageMs: number;\n    readonly currentStreakDays: number;\n    readonly longestStreakDays: number;\n}"
          },
          {
            "name": "PlanCreditSummary",
            "declaration": "export interface PlanCreditSummary {\n    readonly cacheHitRate?: number;\n    readonly offPeakRate?: number;\n    readonly totalCredits?: number;\n}"
          },
          {
            "name": "PlanDecodeSpeed",
            "declaration": "export interface PlanDecodeSpeed {\n    readonly days: readonly string[];\n    readonly proMax: readonly number[];\n    readonly lite: readonly number[];\n}"
          },
          {
            "name": "PlanModelShare",
            "declaration": "export interface PlanModelShare {\n    readonly model: string;\n    readonly tokens: number;\n}"
          },
          {
            "name": "PlanModelUsage",
            "declaration": "export interface PlanModelUsage {\n    readonly days: readonly string[];\n    readonly calls: number;\n    readonly tokens: number;\n    readonly models: readonly PlanModelShare[];\n}"
          },
          {
            "name": "PlanQuotaLimit",
            "declaration": "export interface PlanQuotaLimit {\n    readonly type: string;\n    readonly unit?: number;\n    readonly number?: number;\n    readonly usage?: number;\n    readonly currentValue?: number;\n    readonly remaining?: number;\n    readonly percentage?: number;\n    readonly nextResetTime?: number;\n    readonly usageDetails?: readonly { readonly modelCode?: string; readonly displayName?: string; readonly usage?: number; }[];\n}"
          },
          {
            "name": "PlanQuotaSnapshot",
            "declaration": "export interface PlanQuotaSnapshot {\n    readonly deployment: ZhipuPlanDeployment;\n    readonly fetchedAt: number;\n    readonly stale: boolean;\n    readonly level?: string;\n    readonly limits: readonly PlanQuotaLimit[];\n    readonly primary?: PlanQuotaLimit;\n}"
          },
          {
            "name": "PlanResetKind",
            "declaration": "export type PlanResetKind = 'five_hour' | 'week';"
          },
          {
            "name": "PlanResetOpportunity",
            "declaration": "export interface PlanResetOpportunity {\n    readonly expireAt: number;\n}"
          },
          {
            "name": "PlanResetStatus",
            "declaration": "export interface PlanResetStatus {\n    readonly fiveHour: readonly PlanResetOpportunity[];\n    readonly week: readonly PlanResetOpportunity[];\n    readonly fiveHourUsedAt?: number;\n    readonly weekUsedAt?: number;\n    readonly hasUnreadHistory: boolean;\n}"
          },
          {
            "name": "PlanSubscription",
            "declaration": "export interface PlanSubscription {\n    readonly productName: string;\n    readonly status: string;\n    readonly inCurrentPeriod: boolean;\n    readonly autoRenew: boolean;\n    readonly renewTime?: string;\n    readonly billingCycle?: string;\n    readonly validRange?: string;\n    readonly period?: number;\n}"
          },
          {
            "name": "PlanToolShare",
            "declaration": "export interface PlanToolShare {\n    readonly tool: string;\n    readonly calls: number;\n}"
          },
          {
            "name": "PlanToolUsage",
            "declaration": "export interface PlanToolUsage {\n    readonly searches: number;\n    readonly webReads: number;\n    readonly zreads: number;\n    readonly tools: readonly PlanToolShare[];\n}"
          },
          {
            "name": "PlanUsageRange",
            "declaration": "export type PlanUsageRange = '7d' | '30d' | 'all';"
          },
          {
            "name": "PlanUsageReport",
            "declaration": "export interface PlanUsageReport {\n    readonly deployment: ZhipuPlanDeployment;\n    readonly range: PlanUsageRange;\n    readonly fetchedAt: number;\n    readonly models: PlanModelUsage;\n    readonly tools: PlanToolUsage;\n    readonly activity: PlanActivitySummary;\n    readonly credits: PlanCreditSummary;\n    readonly decodeSpeed: PlanDecodeSpeed;\n    readonly subscriptions: readonly PlanSubscription[];\n}"
          },
          {
            "name": "ZhipuPlanAccountPayload",
            "declaration": "export interface ZhipuPlanAccountPayload {\n    readonly deployment: ZhipuPlanDeployment;\n    readonly planKind: ZhipuPlanKind;\n    readonly accountId: string;\n    readonly accountLabel: string;\n    readonly accessToken: string;\n    readonly zcodeJwt: string;\n    readonly accessTokenExpiresAt: number | undefined;\n    readonly jwtExpiresAt: number | undefined;\n    readonly organizationId?: string;\n    readonly projectId?: string;\n    readonly signedInAt: number;\n}"
          },
          {
            "name": "ZhipuPlanAccountView",
            "declaration": "export interface ZhipuPlanAccountView {\n    readonly deployment: ZhipuPlanDeployment;\n    readonly planKind: ZhipuPlanKind;\n    readonly accountId: string;\n    readonly accountLabel: string;\n    readonly accessTokenExpiresAt?: number;\n    readonly jwtExpiresAt?: number;\n    readonly jwtExpired: boolean;\n}"
          },
          {
            "name": "ZhipuPlanDeployment",
            "declaration": "export type ZhipuPlanDeployment = 'bigmodel' | 'zai';"
          },
          {
            "name": "ZhipuPlanKind",
            "declaration": "export type ZhipuPlanKind = 'individual-coding-plan' | 'team-coding-plan' | 'start-plan';"
          },
          {
            "name": "ZhipuPlanLoginState",
            "declaration": "export type ZhipuPlanLoginState = { readonly state: 'idle'; } | { readonly state: 'waiting'; readonly authorizeUrl?: string; } | { readonly state: 'failed'; readonly message: string; } | { readonly state: 'signed-in'; };"
          },
          {
            "name": "ZhipuPlanStatus",
            "declaration": "export type ZhipuPlanStatus = { readonly state: 'signed-out'; } | { readonly state: 'signed-in'; readonly account: ZhipuPlanAccountView; };"
          }
        ]
      }
    ],
    "events": [],
    "objects": []
  },
}
