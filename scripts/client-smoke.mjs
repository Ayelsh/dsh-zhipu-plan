/**
 * Materialize the built browser bundle under Node and activate it against a
 * stub DSH 0.3.0 shell, checking:
 * - the factory materializes with only DSH 0.3.0 module-table answers (`zod`,
 *   `react`, `react/jsx-runtime`, `react-dom`, `react-dom/client`,
 *   `@deepseek-ai/dsh-client-ui-primitives/client`);
 * - `meta.stylesheets` exposes the plugin CSS text via `meta()`;
 * - `apply` mounts this plugin's Remote contribution and registers its
 *   Settings section without mutating `document.head`.
 *
 * @module dsh-zhipu-plan/scripts/client-smoke
 */

import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { resolveDshHarness } from './_dsh-harness.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const HARNESS = resolveDshHarness()
const REACT = HARNESS.resolveReact()
const require = createRequire(join(ROOT, 'package.json'))

/** The DSH 0.3.0 module-table specifiers the shell answers. */
const TABLE = {
  'react': require(REACT.react),
  'react/jsx-runtime': require(REACT.jsxRuntime),
  'react-dom': require(REACT.reactDom),
  'react-dom/client': require(REACT.reactDomClient),
  'zod': require('zod'),
  '@deepseek-ai/dsh-client-ui-primitives/client': {
    Button: () => null,
    Modal: () => null,
    IconCheckOutlineRegular: () => null,
    IconRefreshOutlineRegular: () => null,
    IconSparkleRegular: () => null,
    writeClipboard: async () => {},
  },
}

const registered = new Map()
globalThis.window = {
  __ModuleLoader__: {
    load: ({ id, factory, meta }) => { registered.set(id, { factory, meta }) },
  },
}

await import(pathToFileURL(join(ROOT, 'lib/client.js')).href)
const id = 'dsh-zhipu-plan'
if (!registered.has(id)) throw new Error(`client-smoke: the bundle did not register ${id}`)
const entry = registered.get(id)
if (typeof entry.meta !== 'function') throw new Error('client-smoke: the bundle registered no meta() producer')
const metadata = entry.meta()
const sheetEntry = metadata?.stylesheets?.['src/client/styles.ts']
if (typeof sheetEntry?.text !== 'function') throw new Error('client-smoke: meta.stylesheets["src/client/styles.ts"].text is missing')
const cssText = sheetEntry.text()
if (typeof cssText !== 'string' || !cssText.includes('.dzp-shell') || !cssText.includes('.dzp-backendCard') || !cssText.includes('.dzp-chipTrigger') || !cssText.includes('.dzp-popoverCard')) {
  throw new Error('client-smoke: meta.stylesheets did not return the complete plugin + chip stylesheet')
}

const exported = entry.factory((specifier) => {
  if (!(specifier in TABLE)) throw new Error(`client-smoke: the bundle required ${JSON.stringify(specifier)}, which the DSH 0.3.0 module table does not answer`)
  return TABLE[specifier]
})

for (const name of ['apply', 'inject', 'NS']) {
  if (exported[name] === undefined) throw new Error(`client-smoke: the bundle exports no ${name}`)
}
console.log(`client-smoke: materialized ${id}; inject=${JSON.stringify(exported.inject)}; locale namespace=${exported.NS}`)

const mockDirectoryStore = {
  subscribe: () => () => {},
  getSnapshot: () => ({ current: { provider: 'zai-coding-cn', model: 'glm-5.4' } }),
}
const openSectionCalls = []
const calls = { effects: [], mounts: [], sections: [], dictionaries: [], injections: [] }
const stub = {
  effect: (callback, label) => { calls.effects.push(label); void callback() },
  locale: {
    register: (namespace, dictionaries) => { calls.dictionaries.push({ namespace, languages: Object.keys(dictionaries) }) },
    bind: () => (key) => key,
    getLocale: () => ({ active: 'zh-CN' }),
  },
  remote: {
    $mount: async (contribution) => {
      calls.mounts.push({ package: contribution.package, methods: contribution.descriptors.length })
      return async () => {}
    },
  },
  slots: {
    inject: (name, callback) => { calls.sections.push(name); void callback() },
    register: (entrySpec, component) => {
      calls.sections.push({
        name: entrySpec.name,
        id: entrySpec.id,
        order: entrySpec.order,
        locale: entrySpec.locale,
        label: entrySpec.label?.(),
        inject: entrySpec.inject,
        component: typeof component,
      })
      return () => {}
    },
    entries: (key) => (key === 'sidebar.settings'
      ? [{ store: { create: () => ({ actions: { openSection: (id) => { openSectionCalls.push(id) } } }) } }]
      : []),
  },
  inject: (deps, callback) => {
    calls.injections.push(deps)
    if (Array.isArray(deps) && deps.includes('modelDirectories')) {
      callback({
        ...stub,
        modelDirectories: {
          directoryFor: (sessionId) => {
            if (sessionId === 'boom') throw new Error('session closed')
            return { store: mockDirectoryStore }
          },
        },
      })
    }
    return () => {}
  },
  get: () => undefined,
}

await exported.apply(stub)

if (calls.mounts.length !== 1) throw new Error(`client-smoke: apply mounted ${calls.mounts.length} Remote contributions, expected 1`)
if (calls.mounts[0].package !== id) throw new Error(`client-smoke: mounted ${calls.mounts[0].package}, expected ${id}`)
const section = calls.sections.find(entryItem => typeof entryItem === 'object' && entryItem.name === 'settings.section')
if (section === undefined) throw new Error('client-smoke: apply registered no Settings section')
if (section.component !== 'function') throw new Error('client-smoke: the section registration carries no component')
const chipEntry = calls.sections.find(entryItem => typeof entryItem === 'object' && entryItem.name === 'conversation.input.right')
if (chipEntry === undefined) throw new Error('client-smoke: apply registered no conversation.input.right chip')
if (chipEntry.id !== 'zhipu-plan-quota' || chipEntry.order !== 95) {
  throw new Error(`client-smoke: unexpected chip registration ${JSON.stringify(chipEntry)}`)
}
const injectedOk = chipEntry.inject('session-1')
if (injectedOk.directory !== mockDirectoryStore) throw new Error('client-smoke: chip inject did not bind directory.store')
const injectedMissing = chipEntry.inject('boom')
if (injectedMissing.directory !== undefined) throw new Error('client-smoke: chip inject did not swallow transient missing session error')
injectedOk.onOpenSettings()
if (openSectionCalls[0] !== 'zhipu-plan') throw new Error(`client-smoke: onOpenSettings opened ${JSON.stringify(openSectionCalls)}, expected ["zhipu-plan"]`)
if (calls.dictionaries.length !== 1) throw new Error('client-smoke: apply registered no dictionaries')

const bundle = readFileSync(join(ROOT, 'lib/client.js'), 'utf8')
if (!bundle.startsWith('window.__ModuleLoader__.load({')) throw new Error('client-smoke: the bundle has no module-table wrapper')

console.log(`client-smoke: mounted ${calls.mounts[0].methods} Remote descriptors as ${calls.mounts[0].package}`)
console.log(`client-smoke: meta.stylesheets["src/client/styles.ts"] returned ${cssText.length} bytes of CSS`)
console.log(`client-smoke: registered Settings section "${section.id}" labeled "${section.label}" with locale namespace ${section.locale}`)
console.log(`client-smoke: registered Composer chip "${chipEntry.id}" at order ${chipEntry.order} opening settings "${openSectionCalls[0]}"`)
console.log(`client-smoke: registered dictionaries for ${calls.dictionaries[0].languages.join(', ')}`)
console.log(`client-smoke: effects ${JSON.stringify(calls.effects)}`)
