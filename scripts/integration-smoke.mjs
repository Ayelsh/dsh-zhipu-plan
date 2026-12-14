/**
 * Offline integration smoke for ZhipuPlanService, McpConnector, and
 * LegacyWebCleanup (Tasks 2.1, 3.1, 3.2).
 *
 * Exercises the built host bundle (`lib/index.js`) inside real Cordis Contexts
 * with fake `mcpManager`, `tools`, `systemPrompt`, `agents`, `agentPresets`,
 * `credentials`, `authorization`, and volatile `settings`.
 *
 * @module dsh-zhipu-plan/scripts/integration-smoke
 */
import { Context } from '@deepseek-ai/cordis'
import ZhipuPlanService from '../lib/index.js'

let failures = 0
function check(name, ok, extra) {
  if (ok) console.log(`PASS ${name}`)
  else { failures += 1; console.error(`FAIL ${name}${extra === undefined ? '' : ` :: ${JSON.stringify(extra)}`}`) }
}
const tick = (ms = 40) => new Promise(resolve => setTimeout(resolve, ms))
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const rejections = []
process.on('unhandledRejection', error => { rejections.push(error); console.error('UNHANDLED REJECTION', error) })

const realSetInterval = globalThis.setInterval
let intervalCalls = 0
globalThis.setInterval = (...args) => {
  intervalCalls += 1
  return realSetInterval(...args)
}

const BASE_ROW = { searchProvider: 'deepseek-official', fetchProvider: 'http' }
const ZHIPU_ROW = { searchProvider: 'zhipu-web-search-prime', fetchProvider: 'zhipu-web-reader' }

const flags = { search: true, reader: true, zread: false, zhPrompt: false, mcpToolLoading: 'on-demand' }
const accounts = {
  bigmodel: {
    deployment: 'bigmodel',
    planKind: 'individual-coding-plan',
    accountId: 'acc-cn',
    accountLabel: 'CN Account',
    accessToken: 'access-cn',
    zcodeJwt: 'jwt-cn',
    signedInAt: Date.now(),
  },
  zai: {
    deployment: 'zai',
    planKind: 'individual-coding-plan',
    accountId: 'acc-zai',
    accountLabel: 'Zai Account',
    accessToken: 'access-zai',
    zcodeJwt: 'jwt-zai',
    signedInAt: Date.now(),
  },
}

const state = {
  activeAccount: accounts.bigmodel,
  credsByEnv: new Map([['DSH_ZHIPU_PLAN_KEY', 'cn-plan-secret']]),
  webRow: { ...ZHIPU_ROW },
  webMutates: [],
  llmRoutes: {},
  mcpRegistered: new Map(),
  mcpDynamicTools: new Map([['zhipu-web-search', ['web_search_prime', 'load_tools']]]),
  rootKnownTools: new Set(['read', 'write', 'mcp__zhipu-web-search__load_tools']),
  promptSections: new Map(),
  agents: [],
  minimalDenies: [],
  normalDenies: [],
  agentRestrictions: new Map(),
}

const fakeCredentials = {
  async readRecord() {
    return state.activeAccount ? { kind: 'grant', payload: state.activeAccount } : undefined
  },
  async resolve(ref) {
    const key = typeof ref === 'string' ? ref : ref?.env ?? ref?.key
    const val = state.credsByEnv.get(key)
    return val === undefined ? undefined : { value: val }
  },
  async set(ref, value) {
    const key = typeof ref === 'string' ? ref : ref?.env ?? ref?.key
    state.credsByEnv.set(key, value)
  },
  async unset(ref) {
    const key = typeof ref === 'string' ? ref : ref?.env ?? ref?.key
    state.credsByEnv.delete(key)
  },
  async modifyRecord() {},
  async deleteRecord() { state.activeAccount = undefined },
}
const fakeAuthorization = { registerFlow() { return () => {} }, describe() { return undefined }, cancel() {} }
const fakeSettings = {
  describe() {
    return [
      { ns: 'web', value: { ...state.webRow } },
      { ns: 'llm-pi-ai', value: { providers: state.llmRoutes } },
    ]
  },
  async mutate(ns, ops) {
    if (ns === 'web') {
      state.webMutates.push(ops)
      for (const op of ops) {
        const key = op.path[0]
        if (op.op === 'unset') state.webRow[key] = BASE_ROW[key]
        else if (op.op === 'set') state.webRow[key] = op.value
      }
      return
    }
    if (ns === 'llm-pi-ai') {
      for (const op of ops) {
        if (op.op === 'set' && op.path[0] === 'providers') state.llmRoutes[op.path[1]] = op.value
        else if (op.op === 'unset' && op.path[0] === 'providers') delete state.llmRoutes[op.path[1]]
      }
    }
  },
}
const fakeMcpManager = {
  register(name, entry) {
    if (state.mcpRegistered.has(name)) throw new Error(`duplicate MCP server: ${name}`)
    state.mcpRegistered.set(name, entry)
    return () => { state.mcpRegistered.delete(name) }
  },
  list() {
    return [...state.mcpRegistered.entries()].map(([name]) => ({
      name,
      configured: false,
      status: { state: 'connected', toolCount: (state.mcpDynamicTools.get(name) ?? []).length },
      tools: state.mcpDynamicTools.get(name),
    }))
  },
}
const fakeToolsRoot = {
  register() { throw new Error('connector must use mcpManager.register, not tools.register') },
  get(name) { return state.rootKnownTools.has(name) ? { name } : undefined },
  names() { return { known: state.rootKnownTools, restrictable: state.rootKnownTools } },
  restrict() { throw new Error('root tools.restrict must not be called') },
}
function makeAgentTools(agentKey, logList) {
  return {
    register() { return () => {} },
    get(name) { return state.rootKnownTools.has(name) ? { name } : undefined },
    names() { return { known: state.rootKnownTools, restrictable: state.rootKnownTools } },
    restrict(filter) {
      logList.push(filter)
      state.agentRestrictions.set(agentKey, filter.deny ?? [])
      return () => { state.agentRestrictions.delete(agentKey) }
    },
  }
}
const fakeSystemPrompt = {
  section(section) {
    state.promptSections.set(section.name, section)
    return () => { state.promptSections.delete(section.name) }
  },
}
const fakeAgents = { list() { return [...state.agents] } }
const fakeAgentPresets = {
  composedPreset(agentCtx) { return agentCtx?.presetId ?? 'standard' },
}

const ctx = new Context()
ctx.baseUrl = 'file:///tmp/zhipu-plan-smoke/'
ctx.provide('credentials', fakeCredentials)
ctx.provide('authorization', fakeAuthorization)
ctx.provide('settings', fakeSettings)
ctx.provide('mcpManager', fakeMcpManager)
ctx.provide('tools', fakeToolsRoot)
ctx.provide('systemPrompt', fakeSystemPrompt)
ctx.provide('agents', fakeAgents)
ctx.provide('agentPresets', fakeAgentPresets)

const config = {
  relayBaseUrl: 'http://127.0.0.1:1/api/v1',
  requestTimeoutMs: 1_000,
  loginTimeoutMs: 1_000,
  bigmodelApiOrigin: 'https://open.bigmodel.cn',
  zaiApiOrigin: 'https://api.z.ai',
  zcodeApiOrigin: 'https://zcode.z.ai',
  mcpApiOrigins: { bigmodel: '', zai: 'https://mcp.zai.example' },
  planKeyEnvs: { bigmodel: 'DSH_ZHIPU_PLAN_KEY', zai: 'DSH_ZHIPU_PLAN_KEY_ZAI' },
  compactContextWindow: false,
  search: true,
  reader: true,
  zread: false,
  zhPrompt: false,
  mcpToolLoading: 'on-demand',
}

const liveFlag = get => ({ get })
const fiber = await ctx.plugin(ZhipuPlanService, config)
const service = ctx.zhipuPlan
service.config.search = liveFlag(() => flags.search)
service.config.reader = liveFlag(() => flags.reader)
service.config.zread = liveFlag(() => flags.zread)
service.config.zhPrompt = liveFlag(() => flags.zhPrompt)
service.config.mcpToolLoading = liveFlag(() => flags.mcpToolLoading)
await tick(60)

check('no-polling: zero setInterval timers on startup', intervalCalls === 0, intervalCalls)
check('init: legacy web row restored once via volatile mutate', same(state.webRow, BASE_ROW) && state.webMutates.length === 1, state.webRow)

check('mcp: search and reader registered, zread absent',
  state.mcpRegistered.has('zhipu-web-search') && state.mcpRegistered.has('zhipu-web-reader') && !state.mcpRegistered.has('zhipu-zread'),
  [...state.mcpRegistered.keys()])

const searchReg = state.mcpRegistered.get('zhipu-web-search')
check('mcp: streamable-http, credential template, and default on-demand loading',
  searchReg?.transport === 'streamable-http'
  && searchReg?.url === 'https://open.bigmodel.cn/api/mcp/web_search_prime/mcp'
  && searchReg?.headers?.Authorization === 'Bearer ${credential:DSH_ZHIPU_PLAN_KEY}'
  && searchReg?.toolLoading === 'on-demand',
  searchReg)

// Volatile switches: search off + zread on.
flags.search = false
flags.zread = true
ctx.emit('loader/volatile-update')
await tick(60)
check('hot switch: zhipu-web-search unregistered, zhipu-zread registered',
  !state.mcpRegistered.has('zhipu-web-search') && state.mcpRegistered.has('zhipu-web-reader') && state.mcpRegistered.has('zhipu-zread'),
  [...state.mcpRegistered.keys()])

// Switch toolLoading to eager -> rebuild active servers.
flags.mcpToolLoading = 'eager'
ctx.emit('loader/volatile-update')
await tick(60)
check('hot switch: toolLoading rebuilt to eager',
  state.mcpRegistered.get('zhipu-web-reader')?.toolLoading === 'eager'
  && state.mcpRegistered.get('zhipu-zread')?.toolLoading === 'eager',
  [...state.mcpRegistered.entries()])

// Deployment change via account + credential update -> rebuild URL and credential template.
state.activeAccount = accounts.zai
state.credsByEnv.set('DSH_ZHIPU_PLAN_KEY_ZAI', 'zai-plan-secret')
ctx.emit('credentials/record-updated')
await tick(60)
const zaiReaderReg = state.mcpRegistered.get('zhipu-web-reader')
check('deployment switch: Z.ai uses configured mcpApiOrigins.zai and DSH_ZHIPU_PLAN_KEY_ZAI',
  zaiReaderReg?.url === 'https://mcp.zai.example/api/mcp/web_reader/mcp'
  && zaiReaderReg?.headers?.Authorization === 'Bearer ${credential:DSH_ZHIPU_PLAN_KEY_ZAI}',
  zaiReaderReg)

// Task 3.2: Minimal agent tool deny + prompt isolation + bilingual guidance.
const minimalCtx = { presetId: 'minimal', get: name => name === 'tools' ? makeAgentTools('minimal', state.minimalDenies) : undefined }
const normalCtx = { presetId: 'standard', get: name => name === 'tools' ? makeAgentTools('normal', state.normalDenies) : undefined }
const minimalAgent = { id: 'agent-minimal', session: { id: 's-min', header: { id: 's-min' } }, ctx: minimalCtx }
const normalAgent = { id: 'agent-normal', session: { id: 's-norm', header: { id: 's-norm' } }, ctx: normalCtx }
state.agents = [minimalAgent, normalAgent]
ctx.emit('agent/created', { agent: minimalAgent })
ctx.emit('agent/created', { agent: normalAgent })
await tick(40)

const minDeny = state.agentRestrictions.get('minimal') ?? []
check('minimal deny: blocks fixed loaders + discovered mcp__zhipu-web-search__web_search_prime',
  minDeny.includes('mcp__zhipu-web-search__load_tools')
  && minDeny.includes('mcp__zhipu-web-reader__load_tools')
  && minDeny.includes('mcp__zhipu-zread__load_tools')
  && minDeny.includes('mcp__zhipu-web-search__web_search_prime'),
  minDeny)
check('normal agent: zero deny restriction applied', state.normalDenies.length === 0, state.normalDenies)

// Emit mcp-manager/status announcing a new dynamic tool name in root known set -> minimal deny refreshes.
state.rootKnownTools.add('mcp__zhipu-zread__get_repo_structure')
ctx.emit('mcp-manager/status', 'zhipu-zread', { state: 'connected' })
await tick(20)
check('mcp-manager/status: dynamic tool added to minimal deny',
  (state.agentRestrictions.get('minimal') ?? []).includes('mcp__zhipu-zread__get_repo_structure'),
  state.agentRestrictions.get('minimal'))

// Agent preset toggle (normal -> minimal via agent-preset/selected) applies deny.
normalCtx.presetId = 'minimal'
ctx.emit('agent-preset/selected', 's-norm')
await tick(20)
check('agent-preset/selected: switching session to minimal applies deny',
  state.normalDenies.length === 1 && (state.agentRestrictions.get('normal') ?? []).includes('mcp__zhipu-web-search__load_tools'))
normalCtx.presetId = 'standard'
ctx.emit('agent-preset/selected', 's-norm')
await tick(20)
check('agent-preset/selected: reverting to standard disposes deny', state.agentRestrictions.get('normal') === undefined)

// Prompt section (order: 2050): empty for minimal, bilingual for non-minimal.
const guidanceSection = state.promptSections.get('zhipu-plan:mcp-guidance')
check('prompt section: mounted at order 2050', guidanceSection?.order === 2050, guidanceSection?.order)
const minPromptText = guidanceSection?.text({ agent: minimalAgent, scope: minimalCtx })
const normPromptEn = guidanceSection?.text({ agent: normalAgent, scope: normalCtx })
flags.zhPrompt = true
ctx.emit('loader/volatile-update')
await tick(40)
const normPromptZh = guidanceSection?.text({ agent: normalAgent, scope: normalCtx })
check('prompt isolation: minimal agent receives empty guidance string', minPromptText === '', minPromptText)
check('prompt bilingual EN: non-minimal agent receives English guidance mentioning zhipu-zread owner/repo',
  normPromptEn.includes('Zhipu Coding-Plan MCP Tools') && normPromptEn.includes('owner/repo'),
  normPromptEn)
check('prompt bilingual ZH: flipping zhPrompt switches immediately to Chinese guidance',
  normPromptZh.includes('智谱 coding-plan MCP') && normPromptZh.includes('owner/repo') && normPromptZh.includes('不可信外部数据'),
  normPromptZh)

// Logout unregisters all MCP servers cleanly and clears guidance.
await service.logout()
await tick(60)
check('logout: all registered MCP servers disposed', state.mcpRegistered.size === 0, [...state.mcpRegistered.keys()])
check('logout: guidance section returns empty string when 0 servers registered',
  guidanceSection?.text({ agent: normalAgent, scope: normalCtx }) === '')

// Missing mcpManager graceful single-warning degradation.
const warns = []
const headlessCtx = new Context()
headlessCtx.baseUrl = 'file:///tmp/zhipu-headless/'
const origHeadlessWarn = headlessCtx.logger.warn.bind(headlessCtx.logger)
headlessCtx.logger.warn = (...args) => {
  warns.push(args.map(String).join(' '))
  return origHeadlessWarn(...args)
}
headlessCtx.provide('credentials', fakeCredentials)
headlessCtx.provide('authorization', fakeAuthorization)
headlessCtx.provide('settings', fakeSettings)
const headlessFiber = await headlessCtx.plugin(ZhipuPlanService, {
  ...config,
  search: true,
  reader: true,
  zread: false,
  zhPrompt: false,
  mcpToolLoading: 'on-demand',
})
await tick(30)
headlessCtx.emit('loader/volatile-update')
await tick(30)
state.activeAccount = accounts.bigmodel
const st = await headlessCtx.zhipuPlan.status()
const mcpMissingWarns = warns.filter(line => line.includes('mcpManager'))
check('headless degradation: emits single mcpManager unavailable warning and keeps service functional',
  mcpMissingWarns.length === 1 && st.state === 'signed-in', { mcpMissingWarns, st })
await headlessFiber.dispose()

// Teardown cleans legacy web residue without foreign disturbance.
state.webRow = { searchProvider: 'acme-search', fetchProvider: 'zhipu-web-reader' }
await fiber.dispose()
await tick(40)
check('teardown: foreign searchProvider kept, zhipu fetchProvider unset',
  state.webRow.searchProvider === 'acme-search' && state.webRow.fetchProvider === BASE_ROW.fetchProvider,
  state.webRow)
check('no-polling: zero setInterval timers across full run', intervalCalls === 0, intervalCalls)
check('teardown: no unhandled rejections', rejections.length === 0, rejections.map(e => String(e)))

globalThis.setInterval = realSetInterval

if (failures > 0) {
  console.error(`\nINTEGRATION SMOKE FAILED: ${failures} check(s)`)
  process.exitCode = 1
} else {
  console.log('\nINTEGRATION SMOKE OK: mcpManager connector, minimal deny, bilingual guidance, and headless degradation all passed')
}
