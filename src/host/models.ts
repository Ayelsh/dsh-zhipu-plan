/**
 * The model catalogs this plugin publishes onto its two pi-ai coding routes,
 * aligned with `@earendil-works/pi-ai@1.9.0`.
 *
 * In `pi-ai@1.9.0`, both `zai-coding-cn` and `zai` ship `glm-5.4`, `glm-5.3`,
 * and `glm-5.3-flash` natively (with `zaiToolStream: true`, strict tool mode,
 * and image resizing), and `glm-5.4` sits first so pickers lead with it.
 * Dropped IDs that no longer exist in upstream `zai-coding-cn` are never
 * emitted as bare `{ id }` entries, which would otherwise lose reasoning and
 * streaming metadata.
 *
 * By default entries are emitted as bare `{ id }` so upstream `pi-ai@1.9.0`
 * capacities (1M context window), modalities, and `zaiToolStream` policies are
 * inherited intact. Setting `compactContextWindow: true` in plugin config caps
 * the 1M coding-plan models at ZCode rev 49+'s conservative `500_000`
 * `contextWindow` without stripping upstream compat or image rules.
 *
 * @module dsh-zhipu-plan/host/models
 */

/** The pi-ai routes this plugin manages, keyed as the settings document keys them. */
export type PluginRouteId = 'zai' | 'zai-coding-cn'

/** One request modality a `models` entry may declare. */
export type PluginModality = 'text' | 'image'

/** One pi-ai thinking level, in escalation order. */
export type PluginThinkingLevel = 'off' | 'minimal' | 'low' | 'medium' | 'high' | 'xhigh' | 'max'

/**
 * The compat switches a zai-route entry may declare, narrowed to the fields
 * `llm-pi-ai` accepts on `openai-completions`. Redundant defaults such as
 * `supportsDeveloperRole: false` are intentionally omitted so upstream
 * catalog definitions pass through cleanly.
 */
export interface PluginModelCompat {
  supportsStore?: boolean
  supportsReasoningEffort?: boolean
  maxTokensField?: 'max_tokens' | 'max_completion_tokens'
  thinkingFormat?: 'zai'
}

/** One `llm-pi-ai` `models` entry as this module declares it; only `id` is required. */
export interface PluginModelEntry {
  id: string
  name?: string
  contextWindow?: number
  maxTokens?: number
  input?: readonly PluginModality[]
  reasoningEfforts?: false | { readonly [level in PluginThinkingLevel]?: string | null }
  compat?: PluginModelCompat
}

/** Options controlling how the coding-plan catalog entries are shaped. */
export interface ModelCatalogOptions {
  /** Cap 1M upstream models to ZCode's conservative 500,000-token context window. */
  readonly compactContextWindow?: boolean
}

/** Conservative coding-plan context cap aligned with ZCode rev 49+. */
export const ZCODE_COMPACT_CONTEXT_WINDOW = 500_000

const COMPACT_CONTEXT_IDS: ReadonlySet<string> = new Set([
  'glm-5.4',
  'glm-5.3',
  'glm-5.3-flash',
  'glm-5.3-highspeed',
  'glm-5.2',
  'glm-5.2-highspeed',
])

/**
 * Catalog entries each coding route serves while lit, newest flagship first.
 * Every entry exists in `pi-ai@1.9.0`'s matching built-in catalog so bare `{ id }`
 * inherits upstream `zaiToolStream`, reasoning, and image resize behavior.
 */
export const PLUGIN_MODEL_ROUTES: Record<PluginRouteId, readonly PluginModelEntry[]> = {
  'zai-coding-cn': [
    { id: 'glm-5.4' },
    { id: 'glm-5.3' },
    { id: 'glm-5.3-flash' },
  ],
  zai: [
    { id: 'glm-5.4' },
    { id: 'glm-5.3' },
    { id: 'glm-5.3-flash' },
    { id: 'glm-5.3-highspeed' },
    { id: 'glm-5.2' },
    { id: 'glm-5.2-highspeed' },
    { id: 'glm-5-turbo' },
    { id: 'glm-4.7' },
  ],
}

/** Build the plugin-owned catalog entries for one route with optional 500k cap. */
export function routeCatalogEntries(route: PluginRouteId, options?: ModelCatalogOptions): PluginModelEntry[] {
  const compact = options?.compactContextWindow === true
  return PLUGIN_MODEL_ROUTES[route].map((entry) => {
    if (!compact || !COMPACT_CONTEXT_IDS.has(entry.id)) return { ...entry }
    return { ...entry, contextWindow: ZCODE_COMPACT_CONTEXT_WINDOW }
  })
}

/** The ids one route's list owns, for telling our entries from the user's own. */
function ownedIds(route: PluginRouteId): ReadonlySet<string> {
  return new Set(PLUGIN_MODEL_ROUTES[route].map(entry => entry.id))
}

/**
 * The models array a lit route should carry: this module's entries in
 * declaration order, then every stored entry whose id this module does not
 * own, in stored order (first occurrence wins). The user's own additions —
 * a model they declared by hand on the Models page — survive every sync;
 * ids this module owns are restated from source, so an upgraded release
 * replaces its own previous entries rather than duplicating them.
 */
export function mergeRouteModels(
  stored: unknown,
  route: PluginRouteId,
  options?: ModelCatalogOptions,
): Array<PluginModelEntry | Record<string, unknown>> {
  const owned = ownedIds(route)
  const extras: Array<Record<string, unknown>> = []
  const seen = new Set<string>()
  const storedList = Array.isArray(stored) ? stored : (stored as { models?: unknown } | undefined)?.models
  for (const entry of Array.isArray(storedList) ? storedList : []) {
    const id = typeof entry === 'object' && entry !== null && typeof (entry as { id?: unknown }).id === 'string'
      ? (entry as { id: string }).id
      : undefined
    if (id === undefined || owned.has(id) || seen.has(id)) continue
    seen.add(id)
    extras.push(entry as Record<string, unknown>)
  }
  return [...routeCatalogEntries(route, options), ...extras]
}

/**
 * The profile value a lit route should carry: whatever the stored profile
 * already holds (a display name, headers the user added on the Models page),
 * with this plugin's two owned fields restated.
 */
export function routeProfileValue(
  stored: unknown,
  apiKeyEnv: string,
  route: PluginRouteId,
  options?: ModelCatalogOptions,
): Record<string, unknown> {
  const base = typeof stored === 'object' && stored !== null && !Array.isArray(stored)
    ? { ...(stored as Record<string, unknown>) }
    : {}
  return { ...base, apiKeyEnv, models: mergeRouteModels(stored, route, options) }
}

/** Absent-equivalent values a schemastery round-trip may materialize for an unset field. */
function absentish(value: unknown): boolean {
  return value === undefined || value === null
    || (typeof value === 'object' && !Array.isArray(value) && Object.keys(value as object).length === 0)
    || (Array.isArray(value) && value.length === 0)
}

/** One entry reduced to the fields a comparison owns, with stable key order. */
function normalizeEntry(entry: unknown): unknown {
  if (typeof entry !== 'object' || entry === null) return entry
  const source = entry as Record<string, unknown>
  const normalized: Record<string, unknown> = {}
  for (const key of ['id', 'name', 'contextWindow', 'maxTokens', 'input', 'reasoningEfforts', 'compat']) {
    const value = source[key]
    if (absentish(value) && !(key === 'reasoningEfforts' && value === false)) continue
    normalized[key] = value
  }
  return normalized
}

/** JSON with sorted object keys, so stored order never reads as drift. */
function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`
  if (typeof value === 'object' && value !== null) {
    const source = value as Record<string, unknown>
    return `{${Object.keys(source).sort().map(key => `${JSON.stringify(key)}:${stableJson(source[key])}`).join(',')}}`
  }
  return JSON.stringify(value) ?? 'null'
}

/**
 * Whether the stored profile differs from what this plugin would write, in
 * the two fields the plugin owns. Everything else on the profile — the
 * user's display name, headers, capacities — is theirs; drift there is not
 * ours to repair.
 */
export function profileDrifts(
  stored: unknown,
  apiKeyEnv: string,
  route: PluginRouteId,
  options?: ModelCatalogOptions,
): boolean {
  if (typeof stored !== 'object' || stored === null || Array.isArray(stored)) return true
  const profile = stored as Record<string, unknown>
  if (profile.apiKeyEnv !== apiKeyEnv) return true
  return stableJson(Array.isArray(profile.models) ? profile.models.map(normalizeEntry) : [])
    !== stableJson(mergeRouteModels(stored, route, options).map(normalizeEntry))
}
