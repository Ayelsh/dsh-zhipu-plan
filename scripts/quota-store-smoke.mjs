/**
 * Offline state-store test for `src/client/quota-store.ts`.
 *
 * Verifies:
 * 1) Multiple subscribers coalesce initial bootstrap and concurrent `refresh()` calls;
 * 2) Ref-counted `retainPolling()` starts timers only while subscribers > 0;
 * 3) `document.hidden` + `visibilitychange` gates background polling and refreshes on return;
 * 4) Mutations (`spendReset`, `logout`) broadcast synchronously across all subscribers.
 *
 * @module dsh-zhipu-plan/scripts/quota-store-smoke
 */

import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'
import { resolveDshHarness } from './_dsh-harness.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const HARNESS = resolveDshHarness()
const REACT = HARNESS.resolveReact()
const require = createRequire(join(ROOT, 'package.json'))

const compiled = await build({
  entryPoints: [join(ROOT, 'src/client/quota-store.ts')],
  bundle: true,
  write: false,
  format: 'cjs',
  platform: 'node',
  external: ['react'],
})

const moduleObj = { exports: {} }
const docListeners = new Map()
const fakeDocument = {
  hidden: false,
  addEventListener(event, handler) {
    let set = docListeners.get(event)
    if (!set) {
      set = new Set()
      docListeners.set(event, set)
    }
    set.add(handler)
  },
  removeEventListener(event, handler) {
    docListeners.get(event)?.delete(handler)
  },
  dispatch(event) {
    for (const handler of [...(docListeners.get(event) ?? [])]) handler()
  },
}

globalThis.document = fakeDocument

runInNewContext(compiled.outputFiles[0].text, {
  module: moduleObj,
  exports: moduleObj.exports,
  require: (id) => (id === 'react' ? require(REACT.react) : require(id)),
  console,
  setInterval,
  clearInterval,
  setTimeout,
  clearTimeout,
  document: fakeDocument,
  Date,
  crypto: globalThis.crypto,
})

const { PlanQuotaStore } = moduleObj.exports

const counts = {
  status: 0,
  loginState: 0,
  quota: 0,
  resetStatus: 0,
  boosterPack: 0,
  mcpQuota: 0,
  useReset: 0,
  logout: 0,
}

const account = {
  deployment: 'zai',
  planKind: 'individual-coding-plan',
  origin: 'https://z.ai',
  signedInAt: 1_700_000_000_000,
  subscriptionTitle: 'GLM Coding Pro',
  keyId: 'k-1',
  jwtExpired: false,
}

let deferredQuotaResolve
let resetSpentAt
const store = new PlanQuotaStore({
  loadAccount: async () => account,
  loadStatus: async () => {
    counts.status += 1
    return { state: 'signed-in', account }
  },
  beginLogin: async () => {},
  loadLoginState: async () => {
    counts.loginState += 1
    return { state: 'signed-in', account }
  },
  cancelLogin: async () => {},
  logout: async () => { counts.logout += 1 },
  loadQuota: () => {
    counts.quota += 1
    if (deferredQuotaResolve !== undefined) {
      const fn = deferredQuotaResolve
      deferredQuotaResolve = undefined
      return new Promise((resolvePromise) => {
        setTimeout(() => { fn(resolvePromise) }, 15)
      })
    }
    return Promise.resolve({
      fetchedAt: Date.now(),
      stale: false,
      limits: [{ type: 'TOKENS_LIMIT', unit: 3, number: 5, percentage: 25, nextResetTime: Date.now() + 3_600_000 }],
      primary: { type: 'TOKENS_LIMIT', unit: 3, number: 5, percentage: 25, nextResetTime: Date.now() + 3_600_000 },
    })
  },
  loadBoosterPack: async () => {
    counts.boosterPack += 1
    return { available: false, fetchedAt: Date.now(), deployment: 'zai', packs: [], products: [] }
  },
  loadMcpQuota: async () => {
    counts.mcpQuota += 1
    return { fetchedAt: Date.now(), deployment: 'zai', items: [] }
  },
  loadResetStatus: async () => {
    counts.resetStatus += 1
    return resetSpentAt === undefined
      ? { fiveHour: [{ expireAt: Date.now() + 3_600_000 }], week: [], hasUnreadHistory: false }
      : { fiveHour: [], week: [], fiveHourUsedAt: resetSpentAt, hasUnreadHistory: false }
  },
  useReset: async () => {
    counts.useReset += 1
    resetSpentAt = Date.now()
  },
  requestResetOpportunity: async () => ({ granted: false, nextTryAt: Date.now() + 60_000 }),
  markResetHistoryRead: async () => {},
})

const seenA = []
const seenB = []
const unsubA = store.subscribe(() => { seenA.push(store.getSnapshot()) })
const unsubB = store.subscribe(() => { seenB.push(store.getSnapshot()) })

// Wait for initial bootstrap triggered by first subscribe.
await new Promise(r => setTimeout(r, 30))
assert.equal(counts.status, 1, 'bootstrap must call loadStatus once across multiple subscribers')
assert.equal(counts.loginState, 1, 'bootstrap must call loadLoginState once across multiple subscribers')
assert.equal(seenA.at(-1)?.status.state, 'signed-in')
assert.equal(seenB.at(-1)?.status.state, 'signed-in')
assert.strictEqual(seenA.at(-1), seenB.at(-1), 'all subscribers must receive identical snapshot reference')

// 2. Concurrent refresh deduplication.
const quotasBefore = counts.quota
deferredQuotaResolve = (res) => res({
  fetchedAt: Date.now(),
  stale: false,
  limits: [{ type: 'TOKENS_LIMIT', unit: 3, number: 5, percentage: 40, nextResetTime: Date.now() + 3_600_000 }],
  primary: { type: 'TOKENS_LIMIT', unit: 3, number: 5, percentage: 40, nextResetTime: Date.now() + 3_600_000 },
})
await Promise.all([store.refresh(), store.refresh(), store.refresh()])
assert.equal(counts.quota - quotasBefore, 1, 'concurrent refresh() calls must coalesce to one loadQuota RPC')
assert.equal(store.getSnapshot().quota?.primary?.percentage, 40)

// 3. Ref-counted retainPolling and visibility gating.
assert.equal(store.activePollSubscribers(), 0)
assert.equal(store.isPollingActive(), false)

const release1 = store.retainPolling()
assert.equal(store.activePollSubscribers(), 1)
assert.equal(store.isPollingActive(), true, 'first active consumer starts polling')

const release2 = store.retainPolling()
assert.equal(store.activePollSubscribers(), 2)
assert.equal(store.isPollingActive(), true)

fakeDocument.hidden = true
fakeDocument.dispatch('visibilitychange')
assert.equal(store.isPollingActive(), false, 'hidden document pauses background polling')
assert.equal(store.activePollSubscribers(), 2, 'active subscriber ref-count remains intact while hidden')

fakeDocument.hidden = false
fakeDocument.dispatch('visibilitychange')
assert.equal(store.isPollingActive(), true, 'returning document to visible resumes polling')

release1()
assert.equal(store.activePollSubscribers(), 1)
assert.equal(store.isPollingActive(), true, 'polling stays active while one subscriber remains')
release2()
assert.equal(store.activePollSubscribers(), 0)
assert.equal(store.isPollingActive(), false, 'polling stops completely when all subscribers release')
assert.equal(docListeners.get('visibilitychange')?.size ?? 0, 0, 'visibility listener detaches when ref-count reaches 0')

// 4. Cross-view mutation broadcast (`spendReset` & `logout`).
assert.equal(store.getSnapshot().resets.fiveHour.count, 1)
const releaseForMutation = store.retainPolling()
await store.spendReset('five_hour')
assert.equal(counts.useReset, 1)
assert.equal(store.getSnapshot().resets.fiveHour.count, 0)
assert.strictEqual(seenA.at(-1), seenB.at(-1))

await store.logout()
assert.equal(counts.logout, 1)
assert.equal(store.getSnapshot().status.state, 'signed-out')
assert.equal(store.isPollingActive(), false, 'logout stops polling immediately even with active retain handle')
assert.strictEqual(seenA.at(-1), seenB.at(-1))
assert.equal(seenB.at(-1)?.status.state, 'signed-out')

releaseForMutation()
unsubA()
unsubB()
store.dispose()

// 5. Rejected beginLogin must never stay stuck in 'waiting' even if host returns 'waiting'.
{
  let resolveStalePoll
  let pollCalls = 0
  const errStore = new PlanQuotaStore({
    loadAccount: async () => undefined,
    loadStatus: async () => ({ state: 'signed-out' }),
    beginLogin: async () => {
      await new Promise(r => setTimeout(r, 1_100))
      throw new Error('接口不存在: /api_keys/copy/123')
    },
    loadLoginState: async () => {
      pollCalls += 1
      if (pollCalls === 1) return { state: 'idle' }
      if (pollCalls === 2) {
        return await new Promise((resolvePromise) => {
          resolveStalePoll = () => resolvePromise({ state: 'waiting', authorizeUrl: 'https://auth.example/late' })
        })
      }
      return { state: 'waiting', authorizeUrl: 'https://auth.example/stuck' }
    },
    cancelLogin: async () => {},
    logout: async () => {},
    loadQuota: async () => ({ fetchedAt: Date.now(), stale: false, limits: [] }),
    loadResetStatus: async () => ({ fiveHour: [], week: [], hasUnreadHistory: false }),
    useReset: async () => {},
    requestResetOpportunity: async () => ({ granted: false, nextTryAt: Date.now() + 60_000 }),
    markResetHistoryRead: async () => {},
  })
  const unsub = errStore.subscribe(() => {})
  await new Promise(r => setTimeout(r, 15))
  let caught
  try {
    await errStore.beginLogin('bigmodel', 'individual-coding-plan')
  } catch (error) {
    caught = error
  }
  assert.ok(caught instanceof Error && caught.message.includes('接口不存在'))
  assert.equal(errStore.getSnapshot().loginState.state, 'failed', 'beginLogin error must leave loginState as failed, not waiting')
  resolveStalePoll?.({ state: 'waiting', authorizeUrl: 'https://auth.example/late' })
  await new Promise(r => setTimeout(r, 30))
  assert.equal(errStore.getSnapshot().loginState.state, 'failed', 'late stale poll response must not overwrite failed state')
  unsub()
  errStore.dispose()
}

console.log('QUOTA STORE SMOKE OK')
