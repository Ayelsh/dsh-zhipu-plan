/**
 * Offline render smoke entry: mounts SettingsTabs (BackendSettings + PlanPanel)
 * and drives capability switches, MCP server status rows, Booster Pack card
 * variants, Team credential refresh, PlanUsagePanel new metrics + MCP quota,
 * and expired-token one-click re-sign-in in JSDOM.
 *
 * @module dsh-zhipu-plan/scripts/render-entry
 */

import { useMemo } from 'react'
import { createRoot } from 'react-dom/client'
import { zh } from '../src/client/locales.ts'
import { BackendSettings } from '../src/client/BackendSettings.tsx'
import { ComposerQuotaChip } from '../src/client/ComposerQuotaChip.tsx'
import { PlanPanel } from '../src/client/PlanPanel.tsx'
import { PlanQuotaStore } from '../src/client/quota-store.ts'
import { SettingsTabs } from '../src/client/SettingsTabs.tsx'
import { STYLE_SHEET } from '../src/client/styles.ts'

const styleEl = document.createElement('style')
styleEl.dataset['dshPlugin'] = 'dsh-zhipu-plan'
styleEl.textContent = STYLE_SHEET
document.head.append(styleEl)

const NOW = Date.now()
const state = {
  readiness: 'signed-out',
  snapshot: {
    writable: true,
    settings: { search: true, reader: true, zread: false, zhPrompt: false, mcpToolLoading: 'on-demand' },
  },
  calls: [],
  planScenario: 'team-with-pack',
  beginLoginCalls: [],
  refreshCredCalls: 0,
  useResetCalls: [],
  openSettingsCalls: 0,
  resetUsedAt: undefined,
  directoryProvider: 'zai-coding-cn',
  directorySnapshot: { current: { provider: 'zai-coding-cn', model: 'glm-5.4' } },
  directoryListeners: new Set(),
}

const directoryStore = {
  subscribe(listener) {
    state.directoryListeners.add(listener)
    return () => { state.directoryListeners.delete(listener) }
  },
  getSnapshot() {
    return state.directorySnapshot
  },
}

function connectorStatusSnapshot() {
  const s = state.snapshot.settings
  const ready = state.readiness === 'ready'
  return {
    readiness: state.readiness,
    deployment: ready ? 'bigmodel' : undefined,
    managerAvailable: true,
    toolLoading: s.mcpToolLoading,
    servers: [
      { id: 'zhipu-web-search', settingKey: 'search', enabled: s.search, registered: ready && s.search, toolLoading: s.mcpToolLoading, state: !s.search ? 'disabled' : ready ? 'connected' : 'inactive' },
      { id: 'zhipu-web-reader', settingKey: 'reader', enabled: s.reader, registered: ready && s.reader, toolLoading: s.mcpToolLoading, state: !s.reader ? 'disabled' : ready ? 'connecting' : 'inactive' },
      { id: 'zhipu-zread', settingKey: 'zread', enabled: s.zread, registered: false, toolLoading: s.mcpToolLoading, state: s.zread ? 'failed' : 'disabled', ...(s.zread ? { message: 'HTTP 401 unauthorized' } : {}) },
    ],
  }
}

const load = async () => state.snapshot
const loadConnectorStatus = async () => connectorStatusSnapshot()
const save = async (key, value) => {
  state.calls.push([key, value])
  if (state.calls.length === 2) throw new Error('settings write refused')
  state.snapshot = { ...state.snapshot, settings: { ...state.snapshot.settings, [key]: value } }
  return state.snapshot
}

const teamAccount = {
  deployment: 'zai',
  planKind: 'team-coding-plan',
  accountId: 'team-1',
  accountLabel: 'Team Lead',
  organizationId: 'org-1',
  projectId: 'proj-1',
  organizationName: 'Acme Org',
  projectName: 'Core Repo',
  jwtExpiresAt: NOW + 86_400_000,
  jwtExpired: false,
}

const sampleQuota = {
  deployment: 'zai',
  fetchedAt: NOW,
  stale: false,
  limits: [
    { type: 'TOKENS_LIMIT', unit: 3, number: 5, percentage: 22, remaining: 78, nextResetTime: NOW + 3_600_000 },
    { type: 'TOKENS_LIMIT', unit: 6, percentage: 18, remaining: 82, nextResetTime: NOW + 86_400_000 },
  ],
}

const sampleUsage = {
  deployment: 'zai',
  range: '7d',
  fetchedAt: NOW,
  models: { days: ['2026-12-10'], calls: 12, tokens: 12000, models: [{ model: 'glm-5.4', tokens: 12000 }] },
  tools: { searches: 2, webReads: 1, zreads: 0, tools: [] },
  activity: { days: [{ date: '2026-12-10', tokens: 12000, mcpCalls: 3 }], totalTokens: 12000, peakDayTokens: 12000, totalUsageMs: 3_600_000, currentStreakDays: 1, longestStreakDays: 1 },
  credits: { cacheHitRate: 0.45, offPeakRate: 0.34, totalCredits: 880 },
  decodeSpeed: { days: ['2026-12-10'], proMax: [95], lite: [140] },
  subscriptions: [],
}

const planProps = {
  t: key => zh[key],
  loadAccount: async () => teamAccount,
  loadStatus: async () => {
    if (state.planScenario === 'expired') return { state: 'expired', account: { ...teamAccount, jwtExpired: true } }
    return { state: 'signed-in', account: teamAccount }
  },
  beginLogin: async (dep, kind) => { state.beginLoginCalls.push([dep, kind]) },
  loadLoginState: async () => ({ state: 'idle' }),
  cancelLogin: async () => {},
  logout: async () => {},
  refreshCredential: async () => { state.refreshCredCalls += 1 },
  loadQuota: async () => {
    if (state.planScenario === 'low-quota') {
      return {
        deployment: 'zai',
        fetchedAt: Date.now(),
        stale: false,
        limits: [{ type: 'TOKENS_LIMIT', unit: 3, number: 5, percentage: 85, remaining: 15, nextResetTime: NOW + 3_600_000 }],
      }
    }
    if (state.planScenario === 'empty-quota') {
      return {
        deployment: 'zai',
        fetchedAt: Date.now(),
        stale: false,
        limits: [{ type: 'TOKENS_LIMIT', unit: 3, number: 5, percentage: 100, remaining: 0, nextResetTime: NOW + 3_600_000 }],
      }
    }
    return { ...sampleQuota, fetchedAt: Date.now() }
  },
  loadBoosterPack: async () => {
    if (state.planScenario === 'team-with-pack' || state.planScenario === 'low-quota' || state.planScenario === 'empty-quota') {
      return { deployment: 'bigmodel', fetchedAt: NOW, available: true, remaining: 42, total: 100, remainingPercentage: 42, packs: [{ id: 'bp-1', name: '加油包', remaining: 42, total: 100 }], products: [] }
    }
    if (state.planScenario === 'no-pack') return { deployment: 'bigmodel', fetchedAt: NOW, available: false, packs: [], products: [] }
    throw new Error('booster failure')
  },
  loadMcpQuota: async () => {
    if (state.planScenario === 'no-mcp') throw new Error('mcp down')
    return { deployment: 'zai', fetchedAt: NOW, total: 2000, used: 500, remaining: 1500, remainingPercentage: 75, items: [] }
  },
  loadUsage: async () => sampleUsage,
  loadResetStatus: async () => (state.resetUsedAt === undefined
    ? { fiveHour: [{ expireAt: NOW + 3_600_000 }], week: [], hasUnreadHistory: false }
    : { fiveHour: [], week: [], fiveHourUsedAt: state.resetUsedAt, hasUnreadHistory: false }),
  useReset: async (kind, idempotencyKey) => {
    state.useResetCalls.push([kind, idempotencyKey])
    state.resetUsedAt = Date.now()
  },
  requestResetOpportunity: async () => ({ granted: false, nextTryAt: NOW + 60_000 }),
  markResetHistoryRead: async () => {},
  currentLocale: () => 'zh-CN',
}

const sharedStore = new PlanQuotaStore({
  ...planProps,
  onResetFailed: detail => (detail ? `${zh.resetFailed} ${detail}` : zh.resetFailed),
})

const tabs = [
  { id: 'web', label: 'tabWeb' },
  { id: 'account', label: 'tabAccount' },
]

globalThis.__probe = {
  calls: () => state.calls.map(([key, value]) => `${key}=${value}`),
  setReadiness: (next) => { state.readiness = next },
  setPlanScenario: (next) => { state.planScenario = next },
  setDirectoryProvider: (provider) => {
    state.directoryProvider = provider
    state.directorySnapshot = provider === null
      ? { current: null }
      : { current: { provider, model: 'glm-5.4' } }
    for (const listener of [...state.directoryListeners]) listener()
  },
  refreshShared: () => sharedStore.refreshStatus().then(() => sharedStore.refresh()),
  logoutShared: () => sharedStore.logout(),
  openSettingsCalls: () => state.openSettingsCalls,
  useResetCalls: () => state.useResetCalls,
  beginLoginCalls: () => state.beginLoginCalls,
  refreshCredCalls: () => state.refreshCredCalls,
  zh,
}

function HarnessShell() {
  const store = useMemo(() => sharedStore, [])
  return (
    <>
      <SettingsTabs
        t={key => zh[key]}
        tabs={tabs}
        render={(id, selectTab) => (id === 'web'
          ? (
            <BackendSettings
              t={key => zh[key]}
              load={load}
              save={save}
              loadConnectorStatus={loadConnectorStatus}
              store={store}
              onOpenAccount={() => { selectTab('account') }}
            />
          )
          : <PlanPanel {...planProps} store={store} />)}
      />
      <div id="composer-bar">
        <ComposerQuotaChip
          t={(key, params) => {
            const raw = zh[key] ?? key
            if (params === undefined) return raw
            return raw.replace(/\{(\w+)\}/gu, (_m, k) => String(params[k] ?? ''))
          }}
          store={store}
          directory={directoryStore}
          currentLocale={() => 'zh-CN'}
          onOpenSettings={() => { state.openSettingsCalls += 1 }}
        />
      </div>
    </>
  )
}

createRoot(document.getElementById('app')).render(<HarnessShell />)
