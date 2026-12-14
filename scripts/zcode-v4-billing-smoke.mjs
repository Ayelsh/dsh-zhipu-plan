/**
 * Offline unit & Cordis-integration test suite covering ZCode v4.0+ billing,
 * symmetric Team keys, Monitor/MCP quota headers, and Token Health recovery
 * (Tasks 4.1 through 4.5). Uses mocked `globalThis.fetch` and Cordis Context.
 *
 * @module dsh-zhipu-plan/scripts/zcode-v4-billing-smoke
 */

import { Context } from '@deepseek-ai/cordis'
import { createHash } from 'node:crypto'
import ZhipuPlanService, {
  resolvePlanKey,
} from '../lib/index.js'

let failures = 0
function check(name, ok, extra) {
  if (ok) console.log(`PASS ${name}`)
  else {
    failures += 1
    console.error(`FAIL ${name}${extra === undefined ? '' : ` :: ${JSON.stringify(extra)}`}`)
  }
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const tick = (ms = 30) => new Promise(resolve => setTimeout(resolve, ms))

function fakeJwt(expSeconds) {
  const h = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')
  const p = Buffer.from(JSON.stringify({ exp: expSeconds, sub: 'u1' })).toString('base64url')
  return `${h}.${p}.sig`
}

const FUTURE_EXP = Math.floor(Date.now() / 1000) + 3600
const PAST_EXP = Math.floor(Date.now() / 1000) - 3600

function makeHarnessContext(initialAccount, initialCreds = new Map()) {
  const state = {
    record: initialAccount === undefined ? undefined : { kind: 'grant', payload: { ...initialAccount } },
    creds: new Map(initialCreds),
    llmRoutes: {},
    mcpRegistered: new Map(),
    calls: [],
  }
  const credentials = {
    async readRecord() { return state.record },
    async modifyRecord(_key, update) { state.record = await update(state.record) },
    async deleteRecord() { state.record = undefined },
    async resolve(ref) {
      const k = typeof ref === 'string' ? ref : ref?.env ?? ref?.key
      const v = state.creds.get(k)
      return v === undefined ? undefined : { value: v }
    },
    async set(ref, value) {
      const k = typeof ref === 'string' ? ref : ref?.env ?? ref?.key
      state.creds.set(k, value)
    },
    async unset(ref) {
      const k = typeof ref === 'string' ? ref : ref?.env ?? ref?.key
      state.creds.delete(k)
    },
  }
  const authorization = {
    registerFlow() { return () => {} },
    describe() { return { key: 'zhipu-plan/account' } },
    async begin() { return { status: 'cancelled' } },
    cancel() {},
  }
  const settings = {
    describe() {
      return [
        { ns: 'web', value: {} },
        { ns: 'llm-pi-ai', value: { providers: state.llmRoutes } },
      ]
    },
    async mutate(ns, ops) {
      if (ns === 'llm-pi-ai') {
        for (const op of ops) {
          if (op.op === 'set' && op.path[0] === 'providers') state.llmRoutes[op.path[1]] = op.value
          else if (op.op === 'unset' && op.path[0] === 'providers') delete state.llmRoutes[op.path[1]]
        }
      }
    },
  }
  const mcpManager = {
    register(name, entry) {
      state.mcpRegistered.set(name, entry)
      return () => { state.mcpRegistered.delete(name) }
    },
    list() { return [] },
  }
  const ctx = new Context()
  ctx.baseUrl = 'file:///tmp/zcode-v4-smoke/'
  ctx.provide('credentials', credentials)
  ctx.provide('authorization', authorization)
  ctx.provide('settings', settings)
  ctx.provide('mcpManager', mcpManager)
  return { ctx, state }
}

const baseConfig = {
  relayBaseUrl: 'https://zcode.z.ai/api/v1',
  requestTimeoutMs: 2_000,
  loginTimeoutMs: 5_000,
  bigmodelApiOrigin: 'https://bigmodel.test',
  zaiApiOrigin: 'https://zai.test',
  zcodeApiOrigin: 'https://zcode.test',
  zcodeAppVersion: '4.0.9',
  mcpApiOrigins: { bigmodel: '', zai: '' },
  planKeyEnvs: { bigmodel: 'DSH_ZHIPU_PLAN_KEY', zai: 'DSH_ZHIPU_PLAN_KEY_ZAI' },
  compactContextWindow: false,
  search: true,
  reader: false,
  zread: false,
  zhPrompt: false,
  mcpToolLoading: 'on-demand',
}

// =========================================================================
// Task 4.1: Start Plan balance endpoint + multi-bucket + empty + stale
// =========================================================================
{
  const { ctx, state } = makeHarnessContext({
    deployment: 'bigmodel',
    planKind: 'start-plan',
    accountId: 'start-1',
    accountLabel: 'Start User',
    accessToken: 'opaque-access',
    zcodeJwt: fakeJwt(FUTURE_EXP),
    signedInAt: 1000,
  }, [['DSH_ZHIPU_PLAN_KEY', fakeJwt(FUTURE_EXP)]])

  const fetchedUrls = []
  let failBalance = false
  let emptyBalance = false
  globalThis.fetch = async (url, init) => {
    fetchedUrls.push({ url: String(url), headers: init?.headers })
    if (failBalance) return new Response('gateway down', { status: 502 })
    if (emptyBalance) {
      return new Response(JSON.stringify({ code: 0, data: { plans: [], balances: [] } }), { status: 200 })
    }
    return new Response(JSON.stringify({
      code: 0,
      data: {
        plans: [{ planName: 'ZCode Start Pro', status: 'ACTIVE' }],
        balances: [
          {
            bucketId: 'b-main',
            showName: '通用算力包',
            meter: 'credits',
            totalUnits: 1000,
            remainingUnits: 720,
            usedUnits: 280,
            periodEnd: 1893456000,
            expiresAt: 1924992000,
          },
          {
            bucketId: 'b-bonus',
            showName: '赠送体验金',
            totalUnits: 200,
            remainingUnits: 200,
          },
        ],
      },
    }), { status: 200 })
  }

  const fiber = await ctx.plugin(ZhipuPlanService, baseConfig)
  await tick(30)
  const q1 = await ctx.zhipuPlan.quota(new AbortController().signal)
  check('4.1 Start Plan hits /api/v1/zcode-plan/billing/balance with app_version & Bearer JWT',
    fetchedUrls.length === 1
    && fetchedUrls[0].url === 'https://zcode.test/api/v1/zcode-plan/billing/balance?app_version=4.0.9'
    && fetchedUrls[0].headers?.Authorization?.startsWith('Bearer '),
    fetchedUrls)
  check('4.1 Start Plan parses multi-bucket balances and projects primary',
    q1.stale === false
    && q1.startPlan?.planName === 'ZCode Start Pro'
    && q1.startPlan?.buckets.length === 2
    && q1.startPlan?.buckets[0].percentage === 28
    && q1.primary?.remaining === 720
    && q1.primary?.percentage === 28,
    q1)

  // Force failure after expiring throttle window by clearing/re-invoking? Test stale fallback cleanly on fresh service where quota cache isn't throttled -> call second instance or clear cache:
  // Re-initialize after logout/sign-in? Better: test stale directly by invoking failBalance after forcing quota throttle expiry isn't exposed, so spin a new fiber with a failure then check empty snapshot vs cached stale! Wait: force quotaFetchStartedAt reset via calling once on fail? Let's test empty snapshot first on a second fiber!
  await fiber.dispose()

  emptyBalance = true
  const hEmpty = makeHarnessContext(state.record.payload, [['DSH_ZHIPU_PLAN_KEY', 'k']])
  const fEmpty = await hEmpty.ctx.plugin(ZhipuPlanService, baseConfig)
  await tick(20)
  const qEmpty = await hEmpty.ctx.zhipuPlan.quota(new AbortController().signal)
  check('4.1 Start Plan handles empty balances gracefully',
    qEmpty.startPlan?.buckets.length === 0 && qEmpty.primary === undefined, qEmpty)
  await fEmpty.dispose()

  // Stale retention: seed snapshot via 1st call -> signOut clears? No, we want to verify 5xx fallback after throttle bypass -> wait 30s? We can mock Date.now briefly!
  emptyBalance = false
  const origNow = Date.now
  let fakeNow = origNow()
  Date.now = () => fakeNow
  const hStale = makeHarnessContext({
    deployment: 'bigmodel',
    planKind: 'start-plan',
    accountId: 's-2',
    accountLabel: 'S2',
    accessToken: 'a2',
    zcodeJwt: fakeJwt(FUTURE_EXP),
    signedInAt: 1000,
  })
  const fStale = await hStale.ctx.plugin(ZhipuPlanService, baseConfig)
  await tick(20)
  const firstOk = await hStale.ctx.zhipuPlan.quota(new AbortController().signal)
  fakeNow += 31_000
  failBalance = true
  const secondStale = await hStale.ctx.zhipuPlan.quota(new AbortController().signal)
  Date.now = origNow
  check('4.1 Start Plan retains previous valid snapshot with stale:true on 5xx failure',
    firstOk.stale === false && secondStale.stale === true && secondStale.startPlan?.buckets.length === 2,
    secondStale)
  await fStale.dispose()
}

// =========================================================================
// Task 4.2: Booster Pack parallel query + deployment routing + degradation
// =========================================================================
{
  const seen = []
  let mode = 'has-pack'
  globalThis.fetch = async (url, init) => {
    seen.push({ url: String(url), auth: init?.headers?.Authorization })
    if (mode === 'fail') return new Response('err', { status: 500 })
    if (String(url).includes('/usage/remaining')) {
      if (mode === 'no-pack') return new Response(JSON.stringify({ success: true, data: { packs: [] } }), { status: 200 })
      return new Response(JSON.stringify({
        success: true,
        data: {
          packs: [{ id: 'bp-1', name: '加油包 100M', total: 100, remaining: 64, status: 'ACTIVE' }],
        },
      }), { status: 200 })
    }
    return new Response(JSON.stringify({
      success: true,
      data: [{ id: 'sku-1', name: 'Coding 加油包', status: 'ON_SALE' }],
    }), { status: 200 })
  }

  const hZai = makeHarnessContext({
    deployment: 'zai',
    planKind: 'individual-coding-plan',
    accountId: 'ind-1',
    accountLabel: 'Ind Zai',
    accessToken: 'biz-zai-tok',
    zcodeJwt: fakeJwt(FUTURE_EXP),
    signedInAt: 1000,
  }, [['DSH_ZHIPU_PLAN_KEY_ZAI', 'pk-zai']])
  const fZai = await hZai.ctx.plugin(ZhipuPlanService, baseConfig)
  await tick(20)

  const bp1 = await hZai.ctx.zhipuPlan.boosterPack(new AbortController().signal)
  check('4.2 boosterPack queries Z.ai bizOrigin endpoints in parallel with accessToken',
    seen.some(c => c.url === 'https://zai.test/api/biz/boosterPack/usage/remaining' && c.auth === 'biz-zai-tok')
    && seen.some(c => c.url === 'https://zai.test/api/biz/boosterPack/products' && c.auth === 'biz-zai-tok')
    && bp1?.available === true && bp1?.remaining === 64 && bp1?.products.length === 1,
    { seen, bp1 })

  mode = 'no-pack'
  const bpEmpty = await hZai.ctx.zhipuPlan.boosterPack(new AbortController().signal)
  check('4.2 boosterPack reports available:false when user owns no packs',
    bpEmpty !== null && bpEmpty.available === false, bpEmpty)

  mode = 'fail'
  const bpFail = await hZai.ctx.zhipuPlan.boosterPack(new AbortController().signal)
  check('4.2 boosterPack degrades cleanly to null on 500 error', bpFail === null, bpFail)
  await fZai.dispose()

  // Non-individual (Team) must return null without calling boosterPack endpoints.
  seen.length = 0
  const hTeam = makeHarnessContext({
    deployment: 'bigmodel',
    planKind: 'team-coding-plan',
    accountId: 'team-1',
    accountLabel: 'Team',
    accessToken: 'biz-cn',
    zcodeJwt: fakeJwt(FUTURE_EXP),
    organizationId: 'org-1',
    projectId: 'proj-1',
    signedInAt: 1000,
  })
  const fTeam = await hTeam.ctx.plugin(ZhipuPlanService, baseConfig)
  const bpTeam = await hTeam.ctx.zhipuPlan.boosterPack(new AbortController().signal)
  check('4.2 boosterPack skips network calls for team-coding-plan', bpTeam === null && seen.length === 0, seen)
  await fTeam.dispose()
}

// =========================================================================
// Task 4.3: PAT exchange across BigModel & Z.ai + auto-refresh + login recovery
// =========================================================================
{
  const createdPayloads = []
  const patRequests = []
  let patIssueCount = 0
  let patDisabled = false
  let patLifetimeSec = 3_600
  let forcePatError = false

  globalThis.fetch = async (url, init) => {
    const u = String(url)
    if (u.endsWith('/api/auth/z/login')) {
      return new Response(JSON.stringify({ code: 200, data: { access_token: 'zai-exchanged' } }), { status: 200 })
    }
    if (u.endsWith('/api/biz/customer/getCustomerInfo')) {
      return new Response(JSON.stringify({
        code: 200,
        data: {
          organizations: [
            {
              organizationId: 'org-team',
              organizationName: 'Acme Org',
              projects: [
                { projectId: 'proj-team', projectName: 'Team Project', projectType: 2 },
                { projectId: 'proj-personal', projectName: '默认项目', projectType: 1 },
              ],
            },
          ],
        },
      }), { status: 200 })
    }
    if (u.includes('/access_tokens') && init?.method === 'POST') {
      patRequests.push({
        url: u,
        auth: init?.headers?.Authorization,
        body: JSON.parse(init.body),
      })
      if (forcePatError) {
        return new Response(JSON.stringify({ code: 404, msg: '接口不存在: /access_tokens' }), { status: 404 })
      }
      if (patDisabled) {
        return new Response(JSON.stringify({ code: 0, data: { enable: false } }), { status: 200 })
      }
      patIssueCount += 1
      return new Response(JSON.stringify({
        code: 0,
        data: {
          enable: true,
          accessToken: `pat-${patIssueCount}`,
          tokenType: 'Bearer',
          expiresIn: patLifetimeSec,
          expiresAt: Math.floor(Date.now() / 1000) + patLifetimeSec,
        },
      }), { status: 200 })
    }
    if (u.endsWith('/api_keys') && init?.method === 'POST') {
      const body = JSON.parse(init.body)
      createdPayloads.push({ url: u, auth: init?.headers?.Authorization, body })
      return new Response(JSON.stringify({ code: 200, data: { apiKey: body.name === 'zcode-team-api-key' ? 'ak-team' : 'ak-personal', keyType: body.keyType, name: body.name } }), { status: 200 })
    }
    if (u.endsWith('/api_keys')) {
      return new Response(JSON.stringify({ code: 200, data: [] }), { status: 200 })
    }
    return new Response('{}', { status: 404 })
  }

  // Personal account excludes projectType: 2 and creates key with usageScene: 1, then exchanges PAT.
  const indRes = await resolvePlanKey({
    deployment: 'bigmodel',
    planKind: 'individual-coding-plan',
    account: {
      deployment: 'bigmodel',
      planKind: 'individual-coding-plan',
      accountId: 'ind-1',
      accountLabel: 'Ind',
      accessToken: 'raw-tok',
      zcodeJwt: 'jwt',
      accessTokenExpiresAt: undefined,
      jwtExpiresAt: undefined,
      signedInAt: 100,
    },
    origins: { bigmodelApiOrigin: 'https://bigmodel.test', zaiApiOrigin: 'https://zai.test' },
    clientVersion: '4.0.9',
    requestTimeoutMs: 2_000,
    signal: undefined,
  })
  check('4.3 Individual plan filters out projectType:2 and issues PAT with zcode clientVersion',
    indRes.key === 'pat-1'
    && indRes.scope === undefined
    && patRequests[0]?.url === 'https://bigmodel.test/api/biz/v1/organization/org-team/projects/proj-personal/api_keys/ak-personal/access_tokens'
    && patRequests[0]?.auth === 'Bearer raw-tok'
    && patRequests[0]?.body?.clientType === 'zcode'
    && patRequests[0]?.body?.clientVersion === '4.0.9'
    && createdPayloads[0]?.body?.name === 'zcode-api-key'
    && createdPayloads[0]?.body?.usageScene === 1,
    { indRes, patRequests, createdPayloads })

  createdPayloads.length = 0
  patRequests.length = 0
  for (const dep of ['bigmodel', 'zai']) {
    const res = await resolvePlanKey({
      deployment: dep,
      planKind: 'team-coding-plan',
      account: {
        deployment: dep,
        planKind: 'team-coding-plan',
        accountId: 't1',
        accountLabel: 'Team',
        accessToken: 'raw-tok',
        zcodeJwt: 'jwt',
        accessTokenExpiresAt: undefined,
        jwtExpiresAt: undefined,
        signedInAt: 100,
      },
      origins: { bigmodelApiOrigin: 'https://bigmodel.test', zaiApiOrigin: 'https://zai.test' },
      clientVersion: '4.0.9',
      requestTimeoutMs: 2_000,
      signal: undefined,
    })
    check(`4.3 ${dep} Team resolves PAT + preserves organizationName/projectName`,
      res.key.startsWith('pat-')
      && res.scope?.organizationId === 'org-team'
      && res.scope?.projectId === 'proj-team'
      && res.scope?.organizationName === 'Acme Org'
      && res.scope?.projectName === 'Team Project',
      res)
  }
  check('4.3 Both BigModel and Z.ai create zcode-team-api-key with keyType:2 & usageScene:1 and exchange via POST access_tokens',
    createdPayloads.length === 2
    && createdPayloads.every(p => p.body.name === 'zcode-team-api-key' && p.body.keyType === 2 && p.body.usageScene === 1)
    && patRequests.length === 2
    && patRequests.every(p => p.body.clientType === 'zcode' && p.body.clientVersion === '4.0.9'),
    { createdPayloads, patRequests })

  patDisabled = true
  let disabledErr
  try {
    await resolvePlanKey({
      deployment: 'bigmodel',
      planKind: 'individual-coding-plan',
      account: {
        deployment: 'bigmodel',
        planKind: 'individual-coding-plan',
        accountId: 'ind-dis',
        accountLabel: 'Dis',
        accessToken: 'raw-tok',
        zcodeJwt: 'jwt',
        accessTokenExpiresAt: undefined,
        jwtExpiresAt: undefined,
        signedInAt: 100,
      },
      origins: { bigmodelApiOrigin: 'https://bigmodel.test', zaiApiOrigin: 'https://zai.test' },
      requestTimeoutMs: 2_000,
      signal: undefined,
    })
  } catch (error) {
    disabledErr = error
  }
  patDisabled = false
  check('4.3 enable:false rejects with zhipu-plan/no-plan instead of falling back',
    disabledErr?.code === 'zhipu-plan/no-plan', disabledErr)

  // Verify refreshCredential() updates PAT and persists planKeyExpiresAt + scope on stored record,
  // and short-lived PAT near expiry refreshes automatically via planKeyFor() before calling monitor.
  patLifetimeSec = 60
  let quotaAuthSeen = ''
  const prevFetchForAuto = globalThis.fetch
  globalThis.fetch = async (url, init) => {
    const u = String(url)
    if (u.includes('/api/monitor/usage/quota/limit')) {
      quotaAuthSeen = init?.headers?.authorization ?? ''
      return new Response(JSON.stringify({ success: true, data: { limits: [{ type: 'TIME_LIMIT', percentage: 10 }] } }), { status: 200 })
    }
    return await prevFetchForAuto(url, init)
  }
  const hRef = makeHarnessContext({
    deployment: 'zai',
    planKind: 'team-coding-plan',
    accountId: 't-ref',
    accountLabel: 'Team Ref',
    accessToken: 'raw-tok',
    zcodeJwt: fakeJwt(FUTURE_EXP),
    signedInAt: 1000,
  })
  const fRef = await hRef.ctx.plugin(ZhipuPlanService, baseConfig)
  await tick(20)
  const refOut = await hRef.ctx.zhipuPlan.refreshCredential()
  const mintedAfterRefresh = patIssueCount
  const expectedFirstPat = `pat-${mintedAfterRefresh}`
  // Because patLifetimeSec === 60 < PAT_REFRESH_LEAD_MS (120s), the next quota read must auto-refresh PAT!
  patLifetimeSec = 3_600
  await hRef.ctx.zhipuPlan.quota(new AbortController().signal)
  const mintedAfterAuto = patIssueCount
  const expectedAutoPat = `pat-${mintedAfterAuto}`
  // Subsequent quota read with 3600s PAT must reuse cached PAT without extra /access_tokens call.
  await hRef.ctx.zhipuPlan.quota(new AbortController().signal)
  const stAfter = await hRef.ctx.zhipuPlan.status()
  check('4.3 refreshCredential + short-TTL PAT auto-refresh in planKeyFor and reuse when fresh',
    refOut.accepted === true
    && expectedFirstPat !== expectedAutoPat
    && mintedAfterAuto === mintedAfterRefresh + 1
    && patIssueCount === mintedAfterAuto
    && quotaAuthSeen === expectedAutoPat
    && hRef.state.creds.get('DSH_ZHIPU_PLAN_KEY_ZAI') === expectedAutoPat
    && typeof hRef.state.record?.payload?.planKeyExpiresAt === 'number'
    && stAfter.state === 'signed-in'
    && stAfter.account.organizationName === 'Acme Org'
    && stAfter.account.projectName === 'Team Project',
    { expectedFirstPat, expectedAutoPat, patIssueCount, quotaAuthSeen, creds: [...hRef.state.creds.entries()], stAfter })
  await fRef.dispose()
  globalThis.fetch = prevFetchForAuto
  patLifetimeSec = 3_600

  // Post-OAuth resolvePlanKey failure during beginLogin MUST transition loginState to 'failed' (never stuck 'waiting').
  forcePatError = true
  const hFail = makeHarnessContext(undefined)
  let registeredFlow
  hFail.ctx.authorization = {
    registerFlow(flow) { registeredFlow = flow; return () => {} },
    describe() { return { key: 'zhipu-plan/account' } },
    async begin(req) {
      const controller = new AbortController()
      await registeredFlow.run({
        signal: controller.signal,
        notify: req.interaction.notify,
        prompt: req.interaction.prompt,
      })
      return { status: 'authorized' }
    },
    cancel() {},
  }
  const origFetch = globalThis.fetch
  globalThis.fetch = async (url, init) => {
    const u = String(url)
    if (u.endsWith('/oauth/cli/init')) {
      return new Response(JSON.stringify({
        code: 0,
        data: {
          flow_id: 'f1',
          authorize_url: 'https://auth.example/f1',
          expires_at: Math.floor(Date.now() / 1000) + 300,
          poll_interval_sec: 1,
        },
      }), { status: 200 })
    }
    if (u.includes('/oauth/cli/poll')) {
      return new Response(JSON.stringify({
        code: 0,
        data: {
          status: 'ready',
          token: fakeJwt(FUTURE_EXP),
          user: { user_id: 'u-fail', name: 'Fail User' },
          bigmodel: { access_token: 'biz-tok' },
        },
      }), { status: 200 })
    }
    return await origFetch(url, init)
  }
  const fFail = await hFail.ctx.plugin(ZhipuPlanService, baseConfig)
  await tick(20)
  let loginErr
  try {
    await hFail.ctx.zhipuPlan.beginLogin('bigmodel', 'individual-coding-plan', new AbortController().signal)
  } catch (error) {
    loginErr = error
  }
  const stFail = hFail.ctx.zhipuPlan.loginState()
  check('4.3 post-OAuth PAT failure transitions loginState to failed cleanly (never stuck waiting)',
    loginErr !== undefined
    && stFail.state === 'failed'
    && typeof stFail.message === 'string'
    && stFail.message.includes('接口不存在'),
    { loginErr: String(loginErr), stFail })
  forcePatError = false
  await fFail.dispose()
}

// =========================================================================
// Task 4.4: Bare authorization monitor header & 5-header official MCP quota
// =========================================================================
{
  const requests = []
  let failMcp = false
  globalThis.fetch = async (url, init) => {
    const u = String(url)
    requests.push({ url: u, headers: init?.headers })
    if (u.includes('/api/monitor/usage/quota/limit')) {
      return new Response(JSON.stringify({
        success: true,
        data: { level: 'pro', limits: [{ type: 'TIME_LIMIT', percentage: 15, remaining: 85 }] },
      }), { status: 200 })
    }
    if (u.includes('/api/monitor/usage/daily-activity')) {
      return new Response(JSON.stringify({
        success: true,
        data: { summary: { totalTokens: 500, dailyActivityList: [{ date: '2026-12-01', totalTokens: 500, mcpCalls: 12 }] } },
      }), { status: 200 })
    }
    if (u.includes('/api/monitor/credit-usage/usage-detail')) {
      return new Response(JSON.stringify({
        success: true,
        data: { summary: { cacheHitRate: { value: 0.42 }, offPeakUsageRate: { value: 0.31 }, totalCredits: { value: 1250 } } },
      }), { status: 200 })
    }
    if (u.includes('/api/v1/mcp/usage')) {
      if (failMcp) return new Response('down', { status: 502 })
      return new Response(JSON.stringify({
        code: 0,
        data: { total: 4000, used: 1200, remaining: 2800, items: [{ name: 'web-search', used: 900 }] },
      }), { status: 200 })
    }
    return new Response(JSON.stringify({ success: true, data: {} }), { status: 200 })
  }

  const hMon = makeHarnessContext({
    deployment: 'bigmodel',
    planKind: 'team-coding-plan',
    accountId: 'm1',
    accountLabel: 'Monitor Team',
    accessToken: 'access-m1',
    zcodeJwt: fakeJwt(FUTURE_EXP),
    organizationId: 'org-9',
    projectId: 'proj-9',
    signedInAt: 1000,
  }, [['DSH_ZHIPU_PLAN_KEY', 'bare-plan-secret']])
  const fMon = await hMon.ctx.plugin(ZhipuPlanService, baseConfig)
  await tick(20)

  await hMon.ctx.zhipuPlan.quota(new AbortController().signal)
  const usage = await hMon.ctx.zhipuPlan.usage('7d', 'Asia/Shanghai', new AbortController().signal)
  const mcp = await hMon.ctx.zhipuPlan.mcpQuota(new AbortController().signal)

  const monitorCalls = requests.filter(r => r.url.includes('/api/monitor/'))
  check('4.4 ALL monitor endpoints use bare authorization:<planKey> (no Bearer prefix)',
    monitorCalls.length >= 2 && monitorCalls.every(r => r.headers?.authorization === 'bare-plan-secret' && r.headers?.Authorization === undefined),
    monitorCalls.map(r => ({ url: r.url, headers: r.headers })))

  check('4.4 usage preserves offPeakRate and totalCredits from credit-usage summary',
    usage.credits.offPeakRate === 0.31 && usage.credits.totalCredits === 1250,
    usage.credits)

  const mcpCall = requests.find(r => r.url === 'https://zcode.test/api/v1/mcp/usage')
  check('4.4 mcpQuota sends full 5-header Team contract and parses quota figures',
    mcpCall !== undefined
    && String(mcpCall.headers?.Authorization).startsWith('Bearer ')
    && mcpCall.headers?.['X-Bigmodel-Authorization'] === 'access-m1'
    && mcpCall.headers?.['Bigmodel-Target-Type'] === 'TEAM'
    && mcpCall.headers?.['Bigmodel-Organization'] === 'org-9'
    && mcpCall.headers?.['Bigmodel-Project'] === 'proj-9'
    && mcp?.remaining === 2800 && mcp?.total === 4000 && mcp?.remainingPercentage === 70,
    { headers: mcpCall?.headers, mcp })

  failMcp = true
  const mcpFail = await hMon.ctx.zhipuPlan.mcpQuota(new AbortController().signal)
  check('4.4 mcpQuota degrades gracefully to null on 502 error', mcpFail === null, mcpFail)
  await fMon.dispose()
}

// =========================================================================
// Task 4.5: Startup expiration + 401/customerInfo probe + race guard + 5xx safety
// =========================================================================
{
  // (a) Startup expired accessToken JWT -> atomic clear of key, routes, and MCP -> status() returns expired.
  const { ctx, state } = makeHarnessContext({
    deployment: 'bigmodel',
    planKind: 'individual-coding-plan',
    accountId: 'exp-1',
    accountLabel: 'Expired User',
    accessToken: fakeJwt(PAST_EXP),
    zcodeJwt: fakeJwt(FUTURE_EXP),
    signedInAt: 1000,
  }, [['DSH_ZHIPU_PLAN_KEY', 'should-be-cleared']])
  state.llmRoutes['zai-coding-cn'] = { apiKeyEnv: 'DSH_ZHIPU_PLAN_KEY', models: [{ id: 'glm-5.4' }] }
  const fiberExp = await ctx.plugin(ZhipuPlanService, baseConfig)
  await tick(40)
  const stExp = await ctx.zhipuPlan.status()
  check('4.5 startup checks accessToken exp -> cleans plan key, llm-pi-ai routes, and MCP; status is expired',
    stExp.state === 'expired'
    && stExp.account.deployment === 'bigmodel'
    && state.creds.get('DSH_ZHIPU_PLAN_KEY') === undefined
    && state.llmRoutes['zai-coding-cn'] === undefined
    && state.mcpRegistered.size === 0,
    { stExp, creds: [...state.creds.entries()], routes: state.llmRoutes, mcp: state.mcpRegistered.size })
  await fiberExp.dispose()

  // (b) Direct 401 from business endpoint invalidates account + benign 502 preserves session.
  let responseMode = '502'
  let customerInfoProbes = 0
  globalThis.fetch = async (url) => {
    const u = String(url)
    if (u.includes('/api/biz/customer/getCustomerInfo')) {
      customerInfoProbes += 1
      if (responseMode === '403-revoked') return new Response('', { status: 200 }) // BigModel zero-byte logout semantics
      return new Response(JSON.stringify({ code: 200, data: { organizations: [] } }), { status: 200 })
    }
    if (u.includes('/api/v1/coding-plan/reset/status')) {
      if (responseMode === '502') return new Response('bad gateway', { status: 502 })
      if (responseMode === '403-revoked') return new Response('forbidden', { status: 403 })
      if (responseMode === '401') return new Response('unauthorized', { status: 401 })
    }
    return new Response('{}', { status: 502 })
  }

  const h401 = makeHarnessContext({
    deployment: 'bigmodel',
    planKind: 'individual-coding-plan',
    accountId: 'live-1',
    accountLabel: 'Live User',
    accessToken: fakeJwt(FUTURE_EXP),
    zcodeJwt: fakeJwt(FUTURE_EXP),
    signedInAt: 2000,
  }, [['DSH_ZHIPU_PLAN_KEY', 'live-key']])
  const f401 = await h401.ctx.plugin(ZhipuPlanService, baseConfig)
  await tick(40)

  // 502 must NOT log out or clear keys!
  try { await h401.ctx.zhipuPlan.resetStatus(new AbortController().signal) } catch { /* expected network error */ }
  const stAfter502 = await h401.ctx.zhipuPlan.status()
  check('4.5 HTTP 502 never logs out or clears derived keys/routes',
    stAfter502.state === 'signed-in' && h401.state.creds.get('DSH_ZHIPU_PLAN_KEY') === 'live-key',
    stAfter502)

  // 403 -> verified via coalesced customerInfo (zero-byte 200 on BigModel) -> invalidates!
  responseMode = '403-revoked'
  try { await h401.ctx.zhipuPlan.resetStatus(new AbortController().signal) } catch { /* expected */ }
  await tick(40)
  const stAfterProbe = await h401.ctx.zhipuPlan.status()
  check('4.5 HTTP 403 verified via BigModel zero-byte customerInfo 200 triggers atomic invalidation',
    customerInfoProbes === 1
    && stAfterProbe.state === 'expired'
    && h401.state.creds.get('DSH_ZHIPU_PLAN_KEY') === undefined
    && h401.state.mcpRegistered.size === 0,
    { customerInfoProbes, stAfterProbe })
  await f401.dispose()

  // (c) Concurrent fresh re-login generation check: old 401 must NOT clobber newer signedInAt account.
  let resolveSlowCall
  globalThis.fetch = async (url) => {
    const u = String(url)
    if (u.includes('/api/v1/coding-plan/reset/status')) {
      return await new Promise((resolve) => { resolveSlowCall = resolve })
    }
    return new Response('{}', { status: 200 })
  }
  const hRace = makeHarnessContext({
    deployment: 'bigmodel',
    planKind: 'individual-coding-plan',
    accountId: 'race-1',
    accountLabel: 'Old Session',
    accessToken: fakeJwt(FUTURE_EXP),
    zcodeJwt: fakeJwt(FUTURE_EXP),
    signedInAt: 1000,
  }, [['DSH_ZHIPU_PLAN_KEY', 'key-v1']])
  const fRace = await hRace.ctx.plugin(ZhipuPlanService, baseConfig)
  await tick(30)
  const inflight = hRace.ctx.zhipuPlan.resetStatus(new AbortController().signal).catch(() => 'errored')
  await tick(10)
  // Overwrite record with newer concurrent login BEFORE slow call rejects with 401!
  hRace.state.record = {
    kind: 'grant',
    payload: {
      deployment: 'bigmodel',
      planKind: 'individual-coding-plan',
      accountId: 'race-1',
      accountLabel: 'Fresh Session',
      accessToken: 'new-token-v2',
      zcodeJwt: fakeJwt(FUTURE_EXP),
      signedInAt: 9999,
    },
  }
  hRace.state.creds.set('DSH_ZHIPU_PLAN_KEY', 'key-v2')
  resolveSlowCall(new Response('unauthorized old token', { status: 401 }))
  await inflight
  await tick(30)
  const stAfterRace = await hRace.ctx.zhipuPlan.status()
  check('4.5 delayed 401 from superseded session never invalidates newer concurrent sign-in',
    stAfterRace.state === 'signed-in'
    && stAfterRace.account.accountLabel === 'Fresh Session'
    && hRace.state.creds.get('DSH_ZHIPU_PLAN_KEY') === 'key-v2',
    stAfterRace)
  await fRace.dispose()
}

if (failures > 0) {
  console.error(`\nZCODE V4 BILLING SMOKE FAILED: ${failures} check(s)`)
  process.exitCode = 1
} else {
  console.log('\nZCODE V4 BILLING SMOKE OK')
}
void createHash
