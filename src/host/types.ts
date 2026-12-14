/**
 * Wire contracts of the `zhipuPlan` Remote namespace: what the browser sees of
 * a signed-in Zhipu coding-plan account. Tokens never appear here — the
 * account view is redacted by construction, so no read path can return one.
 *
 * @module dsh-zhipu-plan/host/types
 */

export {
  PLAN_USAGE_RANGES,
} from '../shared/wire-types.ts'

export type {
  ZhipuPlanDeployment,
  ZhipuPlanKind,
  ZhipuPlanAccountView,
  ZhipuPlanLoginState,
  ZhipuPlanStatus,
  PlanQuotaLimitUsageDetail,
  PlanQuotaLimit,
  PlanQuotaSnapshot,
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
  PlanBackendSettingKey,
  PlanBackendSettingsSnapshot,
  McpToolLoadingMode,
  ZhipuMcpServerId,
  ZhipuConnectorReadiness,
  ZhipuMcpServerState,
  ZhipuConnectorServerStatus,
  ZhipuConnectorStatus,
} from '../shared/wire-types.ts'

declare module '@deepseek-ai/dsh-typert-protocol' {
  interface RemoteErrorDetailsMap {
    /**
     * A Zhipu-plan operation was refused before it reached the deployment:
     * the request was malformed, no credential provider is mounted, or the
     * stored account record is unreadable.
     */
    'zhipu-plan/rejected': { readonly reason: string }
    /** The operation needs a signed-in account and none is stored. */
    'zhipu-plan/not-signed-in': { readonly reason: string }
    /** The account holds no coding-plan entitlement the server recognizes. */
    'zhipu-plan/no-plan': { readonly reason: string }
    /** The account's organization or project could not be resolved for a plan key. */
    'zhipu-plan/missing-org-project': { readonly reason: string }
    /** The stored token has passed its reported expiry. */
    'zhipu-plan/token-expired': { readonly reason: string }
    /** The deployment or relay could not be reached. */
    'zhipu-plan/network': { readonly reason: string }
  }
}

/** One externally sourced search result. */
export interface ZhipuSearchSource {
  /** The result link, always a safe http(s) URL by the time it leaves the surface. */
  readonly url: string
  readonly title?: string
  readonly snippet?: string
  readonly publishedAt?: string
}

/** The search outcome the built-in web service consumes. */
export interface ZhipuSearchOutcome {
  readonly results: readonly ZhipuSearchSource[]
  /** Always false: an over-long result set is pre-truncated, not reported as truncation. */
  readonly truncated: boolean
}

/** The web-fetch outcome the built-in web service consumes. */
export interface ZhipuReadOutcome {
  readonly url: string
  readonly statusCode: 200
  readonly body: { readonly kind: 'text'; readonly content: string }
  readonly truncated: boolean
  readonly title?: string
}

/* The host packages are externalized at build time, so the tool and provider
 * contracts they accept are declared structurally here rather than imported. */

/** One rendered block of a tool result. */
export interface ToolRenderBlock {
  readonly type: 'text'
  readonly text: string
}

/** Structural contract of one tool the host's tools service accepts. */
export interface ToolDefinitionShape {
  readonly name: string
  readonly description: string
  readonly parameters: Record<string, unknown>
  readonly output: {
    readonly schema: Record<string, unknown>
    readonly render: (args: unknown, result: unknown) => readonly ToolRenderBlock[]
    readonly presentationMeta?: (args: unknown, value: unknown) => unknown
  }
  readonly timeoutMs?: number
  readonly isConcurrencySafe?: boolean | (() => boolean)
  readonly presentCall?: (args: unknown) => unknown
  readonly presentResult?: (args: unknown, result: unknown) => unknown
  readonly execute: (args: unknown, context: { readonly signal?: AbortSignal }) => Promise<unknown>
}

/** Structural contract of one search provider the host's web service accepts. */
export interface WebSearchProviderShape {
  readonly id: string
  readonly label?: string
  available(): boolean
  search(request: { readonly query: string; readonly maxResults?: number }, signal?: AbortSignal): Promise<ZhipuSearchOutcome>
}

/** Structural contract of one fetch provider the host's web service accepts. */
export interface WebFetchProviderShape {
  readonly id: string
  readonly label?: string
  available(): boolean
  fetch(request: { readonly url: string }, signal?: AbortSignal): Promise<ZhipuReadOutcome>
}

/** Render context passed by DSH `systemPrompt.assemble()` when invoking dynamic section builders. */
export interface SystemPromptRenderContextShape {
  readonly scope?: AgentContextShape
  readonly agent?: AgentShape
}

/** Structural contract of one system-prompt section the host accepts. */
export interface SystemPromptSectionShape {
  readonly name: string
  readonly order?: number
  readonly interpolate?: boolean
  readonly retirement?: string
  readonly text: string | ((context: SystemPromptRenderContextShape) => string)
}

/** The session identity an agent exposes for preset-scoped re-evaluation. */
export interface AgentSessionShape {
  readonly id?: unknown
  readonly header?: { readonly id?: unknown }
}

/** Structural contract of one live agent the host registry exposes. */
export interface AgentShape {
  readonly id?: unknown
  readonly session?: AgentSessionShape
  readonly ctx: AgentContextShape
}

/** Structural contract of the agent-scoped context services resolve through. */
export interface AgentContextShape {
  get(name: string): unknown
}

/** Structural contract of the host agent registry seam. */
export interface AgentsServiceShape {
  list(): readonly AgentShape[]
}

/** Structural contract of the host agent-preset registry probe. */
export interface AgentPresetsShape {
  composedPreset(ctx: AgentContextShape): string | undefined
}

/** Structural contract of one agent-scoped tool restriction. */
export interface ToolRestrictionShape {
  readonly allow?: readonly string[]
  readonly deny?: readonly string[]
}

/** Structural contract of the host tools service seams this plugin uses. */
export interface ToolsServiceShape {
  register(definition: ToolDefinitionShape): () => void
  get(name: string, scope?: object): ToolDefinitionShape | undefined
  restrict(filter: ToolRestrictionShape): () => void
  names?(scope?: object): { readonly restrictable: ReadonlySet<string>; readonly known: ReadonlySet<string> }
}

/** Registration payload accepted by `@deepseek-ai/dsh-mcp-manager`. */
export interface McpManagedServerEntryShape {
  readonly transport: 'streamable-http'
  readonly url: string
  readonly headers: Readonly<Record<string, string>>
  readonly toolLoading: McpToolLoadingMode
}

/** Live server status entry returned by `ctx.mcpManager.list()`. */
export interface McpServerViewShape {
  readonly name: string
  readonly configured: boolean
  readonly status: {
    readonly state: string
    readonly message?: string
    readonly error?: string
    readonly reason?: string
    readonly toolCount?: number
  }
  readonly tools?: readonly string[]
}

/** Structural contract of DSH `0.3.0`'s `@deepseek-ai/dsh-mcp-manager` service. */
export interface McpManagerShape {
  register(name: string, entry: McpManagedServerEntryShape): () => void
  list(): readonly McpServerViewShape[]
}

/** Structural contract of the host system-prompt service seams this plugin uses. */
export interface SystemPromptServiceShape {
  section(section: SystemPromptSectionShape): () => void
}

/** Structural contract of the host web service seams this plugin uses. */
export interface WebServiceShape {
  registerSearchProvider(provider: WebSearchProviderShape): () => void
  registerFetchProvider(provider: WebFetchProviderShape): () => void
}
