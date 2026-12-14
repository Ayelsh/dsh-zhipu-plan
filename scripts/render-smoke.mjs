/**
 * Offline render smoke for the settings page: bundle the real components with
 * the real React from the harness checkout, mount them in a JSDOM document, and
 * drive the two-view bar and the capability switches (success, refused write,
 * recovery). Not part of the build.
 *
 * The harness checkout is found like the other scripts do it — the first
 * argument, then `DSH_HARNESS_ROOT`, then `ROOT/../../deepseek-harness`.
 *
 * @module dsh-zhipu-plan/scripts/render-smoke
 */

import { build } from 'esbuild'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { resolveDshHarness } from './_dsh-harness.mjs'

const here = fileURLToPath(new URL('.', import.meta.url))
const ROOT = dirname(here)
const HARNESS = resolveDshHarness()
const REACT = HARNESS.resolveReact()
const work = mkdtempSync(join(tmpdir(), 'zhipu-render-'))
const outfile = join(work, 'render.mjs')

await build({
  entryPoints: [join(here, 'render-entry.jsx')],
  outfile,
  bundle: true,
  format: 'esm',
  platform: 'browser',
  jsx: 'automatic',
  logLevel: 'warning',
  alias: {
    'react': REACT.react,
    'react/jsx-runtime': REACT.jsxRuntime,
    'react-dom': REACT.reactDom,
    'react-dom/client': REACT.reactDomClient,
    '@deepseek-ai/dsh-client-ui-primitives/client': join(ROOT, 'scripts', 'preview-primitives.jsx'),
    '@deepseek-ai/dsh-client-ui-primitives': join(ROOT, 'scripts', 'preview-primitives.jsx'),
  },
})

const { JSDOM } = HARNESS.loadJsdom()
const dom = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', { pretendToBeVisual: true })
globalThis.window = dom.window
globalThis.document = dom.window.document
globalThis.HTMLElement = dom.window.HTMLElement
globalThis.Node = dom.window.Node
globalThis.MutationObserver = dom.window.MutationObserver
globalThis.KeyboardEvent = dom.window.KeyboardEvent
globalThis.MouseEvent = dom.window.MouseEvent

await import(pathToFileURL(outfile).href)

const zh = globalThis.__probe.zh
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function until(label, check, timeoutMs = 4000) {
  const deadline = Date.now() + timeoutMs
  for (;;) {
    if (check()) { console.log(`render: ${label}`); return }
    if (Date.now() > deadline) throw new Error(`render: timed out waiting for ${label}`)
    await sleep(10)
  }
}

const tabs = () => [...document.querySelectorAll('[role="tab"]')]
const panels = () => [...document.querySelectorAll('[role="tabpanel"]')]
const shownPanel = () => panels().find((el) => !el.hasAttribute('hidden'))
const switches = () => [...document.querySelectorAll('[role="switch"]')]
const states = () => switches().map((el) => el.getAttribute('aria-checked')).join(',')
const errorText = () => document.querySelector('.dzp-backendRowError')?.textContent ?? null

// The bar: two views, the first one selected without a click.
await until('bar mounted with two tabs', () => tabs().length === 2)
if (tabs().map((el) => el.textContent).join('|') !== `${zh.tabWeb}|${zh.tabAccount}`) {
  throw new Error(`render: the tab labels are ${tabs().map((el) => el.textContent).join('|')}`)
}
if (tabs()[0].getAttribute('aria-selected') !== 'true') throw new Error('render: the first tab is not selected')
if (tabs()[1].getAttribute('aria-selected') !== 'false') throw new Error('render: the second tab starts selected')
if (document.querySelector('.dzp-shell') === null) throw new Error('render: the shell class is missing')
if (document.querySelector('.dzp-tabsThumb') === null) throw new Error('render: the travelling pill is missing')
if (shownPanel()?.querySelector('.dzp-accountStub') !== null) throw new Error('render: the account view is on screen first')
console.log('render: two-view bar, first view selected, shell and pill present')

await until('card mounted with five switches', () => switches().length === 5)
if (!document.querySelector('.dzp-backendCard')) throw new Error('render: the dzp-backendCard class is missing')
if (states() !== 'true,true,false,false,true') throw new Error(`render: initial switch states are ${states()}`)
if (!document.body.textContent.includes(zh.backendNotReadySignedOut)) throw new Error('render: signed-out readiness alert is missing')
if (!document.body.textContent.includes('zhipu-web-search')) throw new Error('render: MCP server rows are missing')
if (!document.body.textContent.includes(zh.backendFootnote)) throw new Error('render: the zh footnote is missing')
console.log('render: card class, 5 switch defaults, signed-out readiness banner, and MCP status rows present')

// A host skin may restyle every [role='switch'] as a switch track. The row
// keeps the switch role for its semantics, so its surface must stay its own
// even when such a sheet lands after ours. These are the real rules from
// dsh-liquid-glass, with its token values resolved to literals.
const hostile = document.createElement('style')
hostile.textContent = [
  "[role='switch'] { border-radius: 999px; }",
  "[role='switch'][aria-checked='true'] { background-color: rgb(61, 90, 254); box-shadow: inset 0 0.5px 0 rgba(255, 255, 255, 0.3); }",
  "[role='switch'][aria-checked='false'] { background-color: rgba(0, 0, 0, 0.16); box-shadow: inset 0 1px 2px rgba(16, 22, 40, 0.12); }",
].join('\n')
document.head.append(hostile)
const view = document.defaultView

// Control: the sheet is live, and it does paint a bare switch track.
const bare = document.createElement('button')
bare.setAttribute('role', 'switch')
bare.setAttribute('aria-checked', 'true')
document.body.append(bare)
const bareStyle = view.getComputedStyle(bare)
if (bareStyle.backgroundColor !== 'rgb(61, 90, 254)') {
  throw new Error(`render: the hostile sheet never applied (a bare switch is ${bareStyle.backgroundColor})`)
}
bare.remove()

const rowStyle = view.getComputedStyle(switches()[0])
if (rowStyle.backgroundColor !== 'rgba(0, 0, 0, 0)') {
  throw new Error(`render: a host skin repainted the row (${rowStyle.backgroundColor})`)
}
if (rowStyle.backgroundImage !== 'none') throw new Error(`render: a host skin painted the row (${rowStyle.backgroundImage})`)
if (rowStyle.borderRadius !== '10px') throw new Error(`render: a host skin reshaped the row (${rowStyle.borderRadius})`)
if (rowStyle.boxShadow !== 'none') throw new Error(`render: a host skin lit the row (${rowStyle.boxShadow})`)
hostile.remove()
console.log('render: the row surface survives a host [role=switch] skin')

switches()[0].click()
await until('search off after the first click', () => states() === 'false,true,false,false,true')
if (globalThis.__probe.calls().join('|') !== 'search=false') throw new Error(`render: calls are ${globalThis.__probe.calls()}`)
if (errorText() !== null) throw new Error('render: an error row appeared on a successful write')
console.log('render: onSet(search, false) observed, no error')

switches()[0].click()
await until('refused write reverts and reports', () => states() === 'false,true,false,false,true' && errorText() === zh.backendSaveFailed)
console.log('render: refused write reverted with the error row')

switches()[0].click()
await until('retry succeeds and clears the error', () => states() === 'true,true,false,false,true' && errorText() === null)
if (globalThis.__probe.calls().join('|') !== 'search=false|search=true|search=true') {
  throw new Error(`render: calls are ${globalThis.__probe.calls()}`)
}
console.log('render: recovery write landed and the error cleared')

// Flip readiness to 'ready' and toggle mcpToolLoading switch -> refreshes connector status.
globalThis.__probe.setReadiness('ready')
switches()[4].click()
await until('mcpToolLoading switches to eager', () => states() === 'true,true,false,false,false' && document.body.textContent.includes(zh.backendServerStateConnected))
if (document.body.textContent.includes(zh.backendNotReadySignedOut)) {
  throw new Error('render: signed-out banner stayed visible after becoming ready')
}
switches()[4].click()
await until('mcpToolLoading switches back to on-demand', () => states() === 'true,true,false,false,true')
console.log('render: mcpToolLoading toggle and live MCP connected status verified')

// Set back to signed-out and verify Open Account CTA switches to account view.
globalThis.__probe.setReadiness('signed-out')
switches()[2].click()
await until('signed-out CTA restored', () => document.querySelector('.dzp-backendWarnAction') !== null)
document.querySelector('.dzp-backendWarnAction').click()
await until('Open Account switches to account view', () => tabs()[1].getAttribute('aria-selected') === 'true')
tabs()[0].click()
await until('back to web view with zread enabled', () => tabs()[0].getAttribute('aria-selected') === 'true' && states() === 'true,true,true,false,true')
// Restore zread=false before tab round-trip check below.
switches()[2].click()
await until('zread restored false', () => states() === 'true,true,false,false,true')

// The bar itself: switch to Account tab -> verify Phase 4 surfaces (Team scope + refresh, Booster Pack, offPeak/totalCredits/MCP quota, expired one-click re-sign-in).
tabs()[1].click()
await until('account view selected', () => tabs()[1].getAttribute('aria-selected') === 'true')
if (tabs()[0].getAttribute('aria-selected') !== 'false') throw new Error('render: the first tab stayed selected')
await until('team scope, booster pack, and credits rendered', () => (
  document.body.textContent.includes('Acme Org / Core Repo')
  && document.body.textContent.includes(zh.quotaBoosterTitle)
  && document.body.textContent.includes(zh.usageOffPeakRate)
  && document.body.textContent.includes(zh.usageTotalCredits)
  && document.body.textContent.includes(zh.usageMcpQuota)
))
console.log('render: team scope, booster pack, offPeakRate, totalCredits, and official MCP quota rendered')

// Trigger Team Refresh credential button.
const buttons = [...document.querySelectorAll('button')]
const refreshCredBtn = buttons.find(b => b.textContent === zh.planRefreshCredential)
if (refreshCredBtn === undefined) throw new Error('render: planRefreshCredential button missing on team account')
refreshCredBtn.click()
await until('credential refresh confirmation', () => (
  globalThis.__probe.refreshCredCalls() === 1 && document.body.textContent.includes(zh.planRefreshDone)
))
console.log('render: Team credential refresh button works cleanly')

// Empty booster pack + failed mcpQuota graceful non-blocking hide.
globalThis.__probe.setPlanScenario('no-pack')
const quotaRefreshBtn = [...document.querySelectorAll('button')].find(b => b.getAttribute('aria-label') === zh.refresh)
quotaRefreshBtn.click()
await until('booster pack hides when unavailable', () => !document.body.textContent.includes(zh.quotaBoosterTitle))
globalThis.__probe.setPlanScenario('no-mcp')
quotaRefreshBtn.click()
await until('MCP quota degrades non-blockingly on failure', () => !document.body.textContent.includes(zh.usageMcpQuota) && document.body.textContent.includes(zh.quotaFiveHour))
console.log('render: booster pack empty and MCP quota failure degrade non-blockingly')

// Expired status alert + one-click Re-sign in button.
globalThis.__probe.setPlanScenario('expired')
quotaRefreshBtn.click()
await until('expired alert and Re-sign in button shown', () => (
  document.body.textContent.includes(zh.planExpiredAlert)
  && [...document.querySelectorAll('button')].some(b => b.textContent === zh.planReSignIn)
))
;[...document.querySelectorAll('button')].find(b => b.textContent === zh.planReSignIn).click()
await until('one-click Re-sign in uses original deployment and planKind', () => (
  JSON.stringify(globalThis.__probe.beginLoginCalls()) === JSON.stringify([['zai', 'team-coding-plan']])
))
console.log('render: expired status banner and one-click Re-sign in verified')

const hiddenWeb = panels().find((el) => el.hasAttribute('hidden'))
if (hiddenWeb === undefined || hiddenWeb.querySelector('[role="switch"]') === null) {
  throw new Error('render: the switches view was unmounted rather than hidden')
}
console.log('render: second view selected, first view hidden but mounted')

tabs()[0].click()
await until('web view restored', () => tabs()[0].getAttribute('aria-selected') === 'true' && states() === 'true,true,false,false,true')
if (errorText() !== null) throw new Error('render: the switch state did not survive the trip')
console.log('render: switching back restored the switch view intact')

// ComposerQuotaChip integration tests using the same shared PlanQuotaStore.
const chipEl = () => document.querySelector('.dzp-chipTrigger')
const popoverEl = () => document.querySelector('.dzp-popoverCard')

// Restore normal signed-in account with quota & reset grant.
globalThis.__probe.setPlanScenario('team-with-pack')
await globalThis.__probe.refreshShared()

await until('composer chip appears on zai-coding-cn with normal tone and reset grant badge', () => {
  const chip = chipEl()
  return chip !== null
    && chip.dataset.tone === 'normal'
    && chip.textContent.includes('78%')
    && chip.querySelector('.dzp-chipResetTag')?.textContent.includes('1')
})

globalThis.__probe.setPlanScenario('low-quota')
await globalThis.__probe.refreshShared()
await until('composer chip transitions to warning tone <= 20%', () => {
  const chip = chipEl()
  return chip !== null && chip.dataset.tone === 'warning' && chip.textContent.includes('15%')
})

globalThis.__probe.setPlanScenario('empty-quota')
await globalThis.__probe.refreshShared()
await until('composer chip transitions to danger tone at 0%', () => {
  const chip = chipEl()
  return chip !== null && chip.dataset.tone === 'danger' && chip.textContent.includes('0%')
})

globalThis.__probe.setPlanScenario('team-with-pack')
await globalThis.__probe.refreshShared()
await until('composer chip returns to normal tone', () => chipEl()?.dataset.tone === 'normal')

// Switching away from Zhipu hides chip cleanly (`null`).
globalThis.__probe.setDirectoryProvider('deepseek')
await until('composer chip returns null for non-Zhipu provider (deepseek)', () => chipEl() === null)
globalThis.__probe.setDirectoryProvider('zai')
await until('composer chip appears for zai provider', () => chipEl() !== null)
globalThis.__probe.setDirectoryProvider(null)
await until('composer chip returns null when no model selected', () => chipEl() === null)
globalThis.__probe.setDirectoryProvider('zai-coding-cn')
await until('composer chip restores on zai-coding-cn', () => chipEl() !== null)

// Clicking chip portals dialog directly under document.body.
chipEl().click()
await until('composer popover portals to document.body', () => {
  const pop = popoverEl()
  return pop !== null
    && pop.getAttribute('role') === 'dialog'
    && pop.parentElement === document.body
    && pop.textContent.includes(zh.quotaFiveHour)
    && pop.textContent.includes(zh.quotaBoosterTitle)
    && pop.textContent.includes(zh.composerOpenSettings)
})

// Clicking Reset inside popover shows two-step confirmation; cancel then confirm spends reset.
const popResetBtn = [...popoverEl().querySelectorAll('button')].find(b => b.textContent === zh.reset)
if (popResetBtn === undefined) throw new Error('render: reset button missing inside composer popover')
popResetBtn.click()
await until('composer popover shows 2-step reset confirmation', () => (
  [...popoverEl().querySelectorAll('button')].some(b => b.textContent === zh.composerConfirmReset)
  && [...popoverEl().querySelectorAll('button')].some(b => b.textContent === zh.composerCancelReset)
))
;[...popoverEl().querySelectorAll('button')].find(b => b.textContent === zh.composerCancelReset).click()
await until('cancel restores single Reset button', () => [...popoverEl().querySelectorAll('button')].some(b => b.textContent === zh.reset))

;[...popoverEl().querySelectorAll('button')].find(b => b.textContent === zh.reset).click()
await until('confirm button appears', () => [...popoverEl().querySelectorAll('button')].some(b => b.textContent === zh.composerConfirmReset))
;[...popoverEl().querySelectorAll('button')].find(b => b.textContent === zh.composerConfirmReset).click()
await until('confirming reset in popover spends grant', () => (
  globalThis.__probe.useResetCalls().length === 1
  && globalThis.__probe.useResetCalls()[0][0] === 'five_hour'
  && chipEl().querySelector('.dzp-chipResetTag') === null
))

// Pressing Escape closes popover and restores focus to trigger chip.
document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
await until('Escape closes composer popover and returns focus to chip', () => (
  popoverEl() === null && document.activeElement === chipEl()
))

// Outside mousedown closes popover cleanly.
chipEl().click()
await until('popover reopens for outside click check', () => popoverEl() !== null)
document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
await until('outside mousedown closes popover', () => popoverEl() === null)

// Open Settings link closes popover and invokes callback.
chipEl().click()
await until('popover opens for Open Settings link', () => popoverEl() !== null)
popoverEl().querySelector('.dzp-popoverLink').click()
await until('Open Settings link invokes callback and closes popover', () => (
  popoverEl() === null && globalThis.__probe.openSettingsCalls() === 1
))

// Signed-out hides chip immediately across shared store.
await globalThis.__probe.logoutShared()
await until('logout unmounts composer chip immediately', () => chipEl() === null)

console.log('render: composer quota chip lifecycle, tones, portal popover, Escape focus return, outside click, and logout sync verified')

rmSync(work, { recursive: true, force: true })
console.log('RENDER OK')
