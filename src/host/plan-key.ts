/**
 * The plan API-key resolver: turn a signed-in account's tokens into the
 * inference credential its deployment accepts.
 *
 * Coding Plans resolve their default organization and project, reuse or create
 * the dedicated API key (`usageScene: 1`), and exchange its key ID for a
 * short-lived Project Access Token via `POST .../api_keys/{id}/access_tokens`.
 * The international deployment exchanges the account token for a business token
 * first; a Start Plan uses its ZCode JWT directly.
 *
 * @module dsh-zhipu-plan/host/plan-key
 */

import type { ZhipuPlanErrorCode } from './errors.ts'
import type { ZhipuPlanAccountPayload } from './record.ts'

/** Resolved business origins the resolver calls. */
export interface PlanKeyOrigins {
  /** Mainland deployment business origin. */
  readonly bigmodelApiOrigin: string
  /** International deployment business origin. */
  readonly zaiApiOrigin: string
}

/** One resolved inference credential and the organization scope it belongs to. */
export interface PlanKeyResolution {
  /** The credential a provider profile reads through its `apiKeyEnv`. */
  readonly key: string
  /**
   * Local epoch-millisecond expiry derived conservatively from `expiresIn`
   * when the deployment issued a short-lived Project Access Token.
   */
  readonly expiresAt?: number
  /** Key ID used to mint the Project Access Token. */
  readonly apiKeyId?: string
  /**
   * Organization and project the key was issued under. Present for team plans,
   * whose monitor reads must name the project the key belongs to; individual
   * keys are account-wide and carry no scope.
   */
  readonly scope?: {
    readonly organizationId: string
    readonly projectId: string
    readonly organizationName?: string
    readonly projectName?: string
  }
}

/** Inputs for one resolution. */
export interface ResolvePlanKeyInput {
  readonly deployment: 'bigmodel' | 'zai'
  /** Which entitlement the account holds; `start-plan` never calls the network. */
  readonly planKind: 'individual-coding-plan' | 'team-coding-plan' | 'start-plan'
  readonly account: ZhipuPlanAccountPayload
  readonly origins: PlanKeyOrigins
  readonly clientVersion?: string
  readonly requestTimeoutMs: number
  readonly signal: AbortSignal | undefined
  readonly now?: () => number
}

/** A failure of one business call, classified for the caller. */
export class PlanKeyError extends Error {
  /**
   * @param code - the wire error class a caller branches on.
   * @param message - what went wrong, safe to show the user.
   */
  constructor(readonly code: Extract<ZhipuPlanErrorCode, 'zhipu-plan/no-plan' | 'zhipu-plan/missing-org-project' | 'zhipu-plan/network'>, message: string) {
    super(message)
    this.name = 'PlanKeyError'
  }
}

/** One business answer's envelope. */
interface BizEnvelope<T> {
  readonly code?: unknown
  readonly msg?: unknown
  readonly data?: T
}

interface RemoteProject {
  readonly projectId?: unknown
  readonly projectName?: unknown
  readonly projectType?: unknown
}

interface RemoteOrganization {
  readonly organizationId?: unknown
  readonly organizationName?: unknown
  readonly projects?: readonly RemoteProject[]
}

interface RemoteApiKeySummary {
  readonly apiKey?: unknown
  readonly keyType?: unknown
  readonly name?: unknown
}

interface ProjectAccessTokenData {
  readonly enable?: unknown
  readonly accessToken?: unknown
  readonly tokenType?: unknown
  readonly expiresIn?: unknown
  readonly expiresAt?: unknown
}

/** Organization/project pair a team-plan call must carry with it. */
interface TeamContext {
  readonly organizationId: string
  readonly projectId: string
}

/** Names, kinds, and usage scene the coding-plan product's keys carry. */
const INDIVIDUAL_KEY_NAME = 'zcode-api-key'
const TEAM_KEY_NAME = 'zcode-team-api-key'
const TEAM_KEY_TYPE = 2
const TEAM_PROJECT_TYPE = '2'
const CODING_PLAN_USAGE_SCENE = 1
const DEFAULT_ORG_NAME = '默认机构'
const DEFAULT_PROJECT_NAME = '默认项目'
const DEFAULT_CLIENT_VERSION = '4.0.0'
const SECOND_MS = 1_000

function readString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined
}

function readPositiveNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : undefined
}

function stripBearer(token: string): string {
  return token.trim().replace(/^Bearer\s+/iu, '')
}

/** Business-code check the deployments share: success is 0 or 200, number or string. */
function isSuccessfulCode(code: unknown): boolean {
  return code === undefined || code === null || code === 0 || code === 200 || code === '0' || code === '200'
}

class TransientBizError extends PlanKeyError {}

/**
 * Call one business endpoint and unwrap its envelope.
 * @throws PlanKeyError `network` when the call fails or the envelope refuses.
 */
async function callBiz<T>(
  url: string,
  headers: Record<string, string>,
  requestTimeoutMs: number,
  signal: AbortSignal | undefined,
  body?: string,
): Promise<T> {
  const timeout = AbortSignal.timeout(requestTimeoutMs)
  const composed = signal === undefined ? timeout : AbortSignal.any([signal, timeout])
  let response: Response
  try {
    response = await fetch(url, {
      method: body === undefined ? 'GET' : 'POST',
      headers,
      ...body === undefined ? {} : { body },
      signal: composed,
    })
  } catch (error) {
    if (signal?.aborted === true) throw error
    throw new TransientBizError('zhipu-plan/network', `the plan service is unreachable: ${String(error)}`)
  }
  let envelope: BizEnvelope<T>
  try {
    envelope = JSON.parse(await response.text()) as BizEnvelope<T>
  } catch {
    const errClass = response.status === 429 || (response.status >= 500 && response.status < 600)
      ? TransientBizError
      : PlanKeyError
    throw new errClass('zhipu-plan/network', `the plan service returned a non-JSON answer (HTTP ${String(response.status)})`)
  }
  if (response.status >= 400 || !isSuccessfulCode(envelope.code)) {
    const message = typeof envelope.msg === 'string' && envelope.msg.length > 0
      ? envelope.msg
      : `the plan service refused the request (HTTP ${String(response.status)})`
    const errClass = response.status === 429 || (response.status >= 500 && response.status < 600)
      ? TransientBizError
      : PlanKeyError
    throw new errClass('zhipu-plan/network', message)
  }
  return (envelope.data ?? null) as T
}

/**
 * Pick the default organization and project.
 * For individual plans, team projects (`projectType === '2'`) are filtered out.
 * @throws PlanKeyError `missing-org-project` when none qualifies.
 */
function pickOrgAndProject(
  customerInfo: { readonly organizations?: readonly RemoteOrganization[] } | null,
  team: boolean,
): {
  organizationId: string
  projectId: string
  organizationName?: string
  projectName?: string
} {
  const rawOrganizations = customerInfo?.organizations ?? []
  const byProjectType = (matchTeam: boolean) => rawOrganizations
    .map(org => ({
      organization: org,
      projects: (org.projects ?? []).filter(project =>
        matchTeam
          ? String(project.projectType ?? '').trim() === TEAM_PROJECT_TYPE
          : String(project.projectType ?? '').trim() !== TEAM_PROJECT_TYPE,
      ),
    }))
    .filter(({ organization, projects }) => readString(organization.organizationId) !== undefined && projects.length > 0)

  const candidates = team
    ? (() => {
      const explicitTeam = byProjectType(true)
      return explicitTeam.length > 0
        ? explicitTeam
        : rawOrganizations
          .map(org => ({ organization: org, projects: org.projects ?? [] }))
          .filter(({ organization, projects }) => readString(organization.organizationId) !== undefined && projects.length > 0)
    })()
    : byProjectType(false)

  const selected = candidates.find(({ organization }) =>
    typeof organization.organizationName === 'string' && organization.organizationName.includes(DEFAULT_ORG_NAME),
  ) ?? candidates[0]
  const projects = selected?.projects ?? []
  const project = projects.find(entry => typeof entry.projectName === 'string' && entry.projectName.includes(DEFAULT_PROJECT_NAME)) ?? projects[0]
  const organizationId = readString(selected?.organization.organizationId)
  const projectId = readString(project?.projectId)
  if (organizationId === undefined || projectId === undefined) {
    throw new PlanKeyError('zhipu-plan/missing-org-project', 'no organization and project could be resolved for this account')
  }
  const organizationName = readString(selected?.organization.organizationName)
  const projectName = readString(project?.projectName)
  return {
    organizationId,
    projectId,
    ...organizationName === undefined ? {} : { organizationName },
    ...projectName === undefined ? {} : { projectName },
  }
}

/** Business headers for one authorization style, plus the team context when given. */
function bizHeaders(authorization: string, teamContext?: TeamContext): Record<string, string> {
  return {
    Authorization: authorization,
    'Content-Type': 'application/json',
    ...teamContext === undefined ? {} : {
      'bigmodel-organization': teamContext.organizationId,
      'bigmodel-project': teamContext.projectId,
    },
  }
}

/**
 * Reuse or create the dedicated plan API key inside one project and return its Key ID.
 * @throws PlanKeyError with the deployment's refusal classes.
 */
async function ensureProjectApiKeyId(input: {
  readonly origin: string
  readonly location: { readonly organizationId: string; readonly projectId: string }
  readonly headers: Record<string, string>
  readonly keyName: string
  readonly teamKeyType: boolean
  readonly requestTimeoutMs: number
  readonly signal: AbortSignal | undefined
}): Promise<string> {
  const { origin, location, headers, keyName, teamKeyType, requestTimeoutMs, signal } = input
  const listUrl = `${origin}/api/biz/v1/organization/${encodeURIComponent(location.organizationId)}/projects/${encodeURIComponent(location.projectId)}/api_keys`
  const listed = await callBiz<readonly RemoteApiKeySummary[]>(listUrl, headers, requestTimeoutMs, signal)
  if (!Array.isArray(listed)) {
    throw new PlanKeyError('zhipu-plan/no-plan', 'the plan service returned an unexpected API key list')
  }
  const usable = listed.find((entry) => {
    if (entry.name !== keyName) return false
    if (teamKeyType) return entry.keyType === TEAM_KEY_TYPE && readString(entry.apiKey) !== undefined
    return true
  })
  const summary = usable ?? await callBiz<RemoteApiKeySummary>(listUrl, headers, requestTimeoutMs, signal, JSON.stringify(
    teamKeyType
      ? { name: keyName, keyType: TEAM_KEY_TYPE, usageScene: CODING_PLAN_USAGE_SCENE }
      : { name: keyName, usageScene: CODING_PLAN_USAGE_SCENE },
  ))
  const apiKey = readString(summary?.apiKey)
  if (apiKey === undefined || (teamKeyType && (summary?.name !== keyName || summary?.keyType !== TEAM_KEY_TYPE))) {
    throw new PlanKeyError('zhipu-plan/no-plan', 'the plan service returned no valid API key ID for this account')
  }
  return apiKey
}

/**
 * Mint a short-lived Project Access Token for an API key ID.
 * Local expiry uses request start time + `expiresIn` so client clock skew cannot falsely invalidate it.
 */
async function issueProjectAccessToken(input: {
  readonly origin: string
  readonly location: { readonly organizationId: string; readonly projectId: string }
  readonly apiKeyId: string
  readonly rawLoginToken: string
  readonly clientVersion: string
  readonly requestTimeoutMs: number
  readonly signal: AbortSignal | undefined
  readonly now: () => number
}): Promise<{ readonly token: string; readonly expiresAt: number }> {
  const { origin, location, apiKeyId, rawLoginToken, clientVersion, requestTimeoutMs, signal, now } = input
  const tokenUrl = `${origin}/api/biz/v1/organization/${encodeURIComponent(location.organizationId)}/projects/${encodeURIComponent(location.projectId)}/api_keys/${encodeURIComponent(apiKeyId)}/access_tokens`
  const headers = bizHeaders(`Bearer ${rawLoginToken}`)
  const body = JSON.stringify({ clientType: 'zcode', clientVersion })

  let data: ProjectAccessTokenData | null = null
  let requestStartedAt = now()
  for (let attempt = 1; ; attempt++) {
    requestStartedAt = now()
    try {
      data = await callBiz<ProjectAccessTokenData>(tokenUrl, headers, requestTimeoutMs, signal, body)
      break
    } catch (error) {
      if (attempt >= 2 || !(error instanceof TransientBizError)) throw error
    }
  }

  if (typeof data !== 'object' || data === null) {
    throw new PlanKeyError('zhipu-plan/no-plan', 'the plan service returned no project access token')
  }
  if (data.enable === false) {
    throw new PlanKeyError('zhipu-plan/no-plan', 'project access tokens are disabled for this account')
  }
  const token = readString(data.accessToken)
  if (token === undefined) {
    throw new PlanKeyError('zhipu-plan/no-plan', 'the plan service returned no project access token')
  }
  if (data.tokenType !== undefined && data.tokenType !== 'Bearer') {
    throw new PlanKeyError('zhipu-plan/no-plan', 'the plan service returned an unsupported project access token type')
  }
  const expiresIn = readPositiveNumber(data.expiresIn)
  if (expiresIn === undefined) {
    throw new PlanKeyError('zhipu-plan/no-plan', 'the plan service returned an invalid project access token lifetime')
  }
  if (data.expiresAt !== undefined && readPositiveNumber(data.expiresAt) === undefined) {
    throw new PlanKeyError('zhipu-plan/no-plan', 'the plan service returned an invalid project access token expiry')
  }
  const expiresAt = requestStartedAt + expiresIn * SECOND_MS
  if (!Number.isFinite(expiresAt) || expiresAt <= now()) {
    throw new PlanKeyError('zhipu-plan/no-plan', 'the issued project access token already expired during retrieval')
  }
  return { token, expiresAt }
}

/**
 * Exchange the account token for the international deployment's business token.
 * @throws PlanKeyError `network` when the exchange fails, `no-plan` when no token comes back.
 */
async function exchangeZaiBusinessToken(
  account: ZhipuPlanAccountPayload,
  origins: PlanKeyOrigins,
  requestTimeoutMs: number,
  signal: AbortSignal | undefined,
): Promise<string> {
  const envelope = await callBiz<{ readonly access_token?: unknown; readonly accessToken?: unknown }>(
    `${origins.zaiApiOrigin}/api/auth/z/login`,
    { 'Content-Type': 'application/json' },
    requestTimeoutMs,
    signal,
    JSON.stringify({ token: account.accessToken }),
  )
  const bizToken = readString(envelope.access_token) ?? readString(envelope.accessToken)
  if (bizToken === undefined) {
    throw new PlanKeyError('zhipu-plan/no-plan', 'the international deployment returned no business token')
  }
  return stripBearer(bizToken)
}

/**
 * Resolve the inference credential one signed-in account uses.
 * @param input - deployment, entitlement, account, origins, clientVersion, and deadlines.
 * @returns a fresh Project Access Token (with its local `expiresAt`) or the ZCode JWT for a Start Plan,
 *   plus the organization scope a team key belongs to.
 * @throws PlanKeyError with the deployment's refusal classes.
 */
export async function resolvePlanKey(input: ResolvePlanKeyInput): Promise<PlanKeyResolution> {
  const { deployment, planKind, account, origins, clientVersion = DEFAULT_CLIENT_VERSION, requestTimeoutMs, signal, now = Date.now } = input
  if (planKind === 'start-plan') {
    // A Start Plan infers with the relay's JWT itself; the quota API reads it as a bearer token.
    return { key: account.zcodeJwt }
  }
  const team = planKind === 'team-coding-plan'
  const origin = deployment === 'bigmodel' ? origins.bigmodelApiOrigin : origins.zaiApiOrigin
  const rawLoginToken = deployment === 'bigmodel'
    ? stripBearer(account.accessToken)
    : await exchangeZaiBusinessToken(account, origins, requestTimeoutMs, signal)

  const customerInfo = await callBiz<{ readonly organizations?: readonly RemoteOrganization[] }>(
    `${origin}/api/biz/customer/getCustomerInfo`,
    bizHeaders(rawLoginToken),
    requestTimeoutMs,
    signal,
  )
  const location = pickOrgAndProject(customerInfo, team)
  const keyAuthorization = team
    ? rawLoginToken
    : deployment === 'zai'
      ? `Bearer ${rawLoginToken}`
      : rawLoginToken
  const apiKeyId = await ensureProjectApiKeyId({
    origin,
    location,
    headers: bizHeaders(keyAuthorization, team ? location : undefined),
    keyName: team ? TEAM_KEY_NAME : INDIVIDUAL_KEY_NAME,
    teamKeyType: team,
    requestTimeoutMs,
    signal,
  })
  const issued = await issueProjectAccessToken({
    origin,
    location,
    apiKeyId,
    rawLoginToken,
    clientVersion,
    requestTimeoutMs,
    signal,
    now,
  })
  return {
    key: issued.token,
    expiresAt: issued.expiresAt,
    apiKeyId,
    ...team ? { scope: location } : {},
  }
}
