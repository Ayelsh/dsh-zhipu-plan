/**
 * Check the built plugin against DSH 0.3.0-rc.1 (either a deepseek-harness
 * checkout or an installed `app.asar`).
 *
 * Usage: `node scripts/verify.mjs [path-to-harness-checkout-or-asar]`
 *
 * @module dsh-zhipu-plan/scripts/verify
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { linkHostPeers, resolveDshHarness } from './_dsh-harness.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const HARNESS = resolveDshHarness()

function fail(message) {
  throw new Error(`verify: ${message}`)
}

for (const relative of ['lib/index.js', 'lib/typert.js', 'lib/client.js']) {
  if (!existsSync(join(ROOT, relative))) fail(`${relative} is missing — run \`pnpm run build\` first`)
}

const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
if (typeof pkg.engines?.dsh !== 'string' || !pkg.engines.dsh.includes('0.3.0')) {
  fail(`package.json engines.dsh must declare ">=0.3.0-rc.1", got ${JSON.stringify(pkg.engines?.dsh)}`)
}

linkHostPeers(HARNESS)

const service = (await import(pathToFileURL(join(ROOT, 'lib/index.js')).href)).default
if (typeof service !== 'function') fail('lib/index.js has no default-exported service class')
if (service.name !== 'ZhipuPlanService') fail(`lib/index.js exports ${service.name}, not ZhipuPlanService`)
if (!Array.isArray(service.inject)) fail('the service declares no inject list')
for (const required of ['credentials', 'authorization']) {
  if (!service.inject.includes(required)) fail(`the service does not inject ${required}`)
}

const { TYPERT } = await import(pathToFileURL(join(ROOT, 'lib/typert.js')).href)
const loader = await import(pathToFileURL(HARNESS.typertLoaderPath).href)
if (typeof loader.validateTypertManifest !== 'function') {
  fail('the harness typert-loader does not export validateTypertManifest')
}
try {
  loader.validateTypertManifest('dsh-zhipu-plan', TYPERT)
} catch (error) {
  fail(`the loader refused the published manifest: ${error.message}`)
}

function assertJsonValue(value, seen = new Set()) {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return
  if (typeof value === 'number') {
    if (Number.isFinite(value)) return
    throw new TypeError('holds a non-finite number')
  }
  if (typeof value === 'object') {
    if (seen.has(value)) throw new TypeError('is cyclic')
    if (Object.getPrototypeOf(value) === Object.prototype || Array.isArray(value)) {
      seen.add(value)
      for (const nested of Object.values(value)) assertJsonValue(nested, seen)
      seen.delete(value)
      return
    }
  }
  throw new TypeError(`holds a ${typeof value}, which JSON cannot represent`)
}

const { accountGrant, useReset } = await import(pathToFileURL(join(ROOT, 'lib/index.js')).href)
if (typeof accountGrant !== 'function') fail('lib/index.js does not export accountGrant')
if (typeof useReset !== 'function') fail('lib/index.js does not export useReset')
const signedInAt = Date.now()
const grant = accountGrant({
  deployment: 'zai',
  planKind: 'individual-coding-plan',
  accountId: 'probe',
  accountLabel: 'probe',
  accessToken: 'access',
  zcodeJwt: 'header.payload.signature',
  accessTokenExpiresAt: undefined,
  jwtExpiresAt: undefined,
  signedInAt,
})
try {
  assertJsonValue(grant.payload)
} catch (error) {
  fail(`the account grant the sign-in writes is refused by the credential store (${error.message})`)
}
for (const key of ['accessTokenExpiresAt', 'jwtExpiresAt']) {
  if (key in grant.payload) fail(`the account grant keeps ${key} as undefined instead of dropping it`)
}
for (const key of ['deployment', 'accessToken', 'zcodeJwt', 'signedInAt']) {
  if (!(key in grant.payload)) fail(`the account grant dropped the required field ${key}`)
}
console.log('verify: the account grant is JSON-representable, as the credential store requires')

const resetInput = {
  zcodeApiOrigin: 'https://reset.invalid',
  zcodeJwt: 'jwt-token',
  accessToken: 'access-token',
  requestTimeoutMs: 5_000,
  signal: undefined,
}
let captured
globalThis.fetch = async (url, init) => {
  captured = { url: String(url), init }
  return new Response(JSON.stringify({ code: 0, data: { used: true } }), { status: 200 })
}
await useReset(resetInput, 'week', 'key-1')
const useBody = JSON.parse(captured.init.body)
if (useBody.reset_type !== 'WEEK') {
  fail(`useReset sends reset_type ${JSON.stringify(useBody.reset_type)}; the service expects "WEEK"`)
}
if (!captured.url.endsWith('/api/v1/coding-plan/reset/use')) fail(`useReset posts to ${captured.url}`)
if (captured.init.headers['X-Bigmodel-Authorization'] !== 'access-token') {
  fail('useReset does not carry the deployment access token the service checks')
}
await useReset(resetInput, 'five_hour', 'key-2')
if (JSON.parse(captured.init.body).reset_type !== 'FIVE_HOUR') {
  fail('useReset does not spell the five-hour window the way the service expects')
}
console.log('verify: the reset request carries the spelling the reset service accepts')

globalThis.fetch = async () => new Response(
  JSON.stringify({ code: 4000, message: 'no week reset available for this account' }),
  { status: 200 },
)
try {
  await useReset(resetInput, 'week', 'key-3')
  fail('a refused reset resolved instead of throwing')
} catch (error) {
  if (!String(error.message).includes('no week reset available')) {
    fail(`a refused reset hid the service's explanation: ${error.message}`)
  }
}
console.log('verify: a refused reset keeps the explanation the service sent')

const patch = readFileSync(join(ROOT, 'cordis.patch.yml'), 'utf8')
const topLevelIds = [...patch.matchAll(/^- id:/gmu)]
const inserts = [...patch.matchAll(/^- insert:/gmu)]
if (topLevelIds.length > 0 || inserts.length !== 1) {
  fail('cordis.patch.yml must be a single insert block; re-declaring other bundles\' rows'
    + ' either blocks uninstall or fails the tree load')
}
if (!/- id: zhipu-plan/.test(patch) || /- id: authorization/.test(patch)) {
  fail('the patch must insert exactly the zhipu-plan row; dsh-base provides authorization itself')
}
console.log('verify: the patch stays insert-only and re-declares nothing dsh-base mounts')

// Check UI-primitive imports against the DSH 0.3.0 `/client` export surface.
{
  const exported = new Set()
  const scanSrc = (file) => {
    if (!existsSync(file)) return
    const text = readFileSync(file, 'utf8')
    for (const match of text.matchAll(/export\s+\{([^}]+)\}/g)) {
      for (const name of match[1].split(',')) {
        const target = name.trim().split(/\s+as\s+/).pop()
        if (target !== '') exported.add(target)
      }
    }
    for (const match of text.matchAll(/export\s+(?:const|function|class)\s+(\w+)/g)) exported.add(match[1])
    for (const match of text.matchAll(/export\s+\*\s+from\s+'([^']+)'/g)) {
      scanSrc(join(dirname(file), match[1]))
    }
  }
  const srcIndex = join(HARNESS.uiPrimitivesDir, 'src', 'index.ts')
  if (existsSync(srcIndex)) {
    scanSrc(srcIndex)
  } else {
    const builtClient = readFileSync(join(HARNESS.uiPrimitivesDir, 'lib', 'client.js'), 'utf8')
    for (const match of builtClient.matchAll(/\bexports\.([A-Za-z_]\w*)\b/g)) {
      exported.add(match[1])
    }
  }
  const imports = new Set()
  for (const file of readdirSync(join(ROOT, 'src/client')).filter(name => name.endsWith('.tsx') || name.endsWith('.ts'))) {
    const text = readFileSync(join(ROOT, 'src/client', file), 'utf8')
    if (/from\s+['"]@deepseek-ai\/dsh-client-ui-primitives['"]/.test(text)) {
      fail(`src/client/${file} still imports bare @deepseek-ai/dsh-client-ui-primitives instead of /client`)
    }
    for (const match of text.matchAll(/import\s+(?:type\s+)?\{([^}]+)\}\s+from\s+'@deepseek-ai\/dsh-client-ui-primitives\/client'/g)) {
      for (const name of match[1].split(',')) {
        const local = name.trim().split(/\s+as\s+/)[0]
        if (local !== '' && !local.startsWith('type ')) imports.add(local)
      }
    }
  }
  const missing = [...imports].filter(name => !exported.has(name))
  if (missing.length > 0) {
    fail(`the running application's UI primitives (/client) no longer export ${missing.join(', ')}`
      + ' — rename the imports or the settings page renders blank')
  }
  console.log(`verify: all ${imports.size} UI-primitive (/client) imports exist in DSH 0.3.0 (${HARNESS.mode})`)
}

// Verify lib/client.js exposes meta.stylesheets and externalizes zod.
{
  const clientCode = readFileSync(join(ROOT, 'lib/client.js'), 'utf8')
  let captured
  const fn = new Function('window', clientCode)
  fn({ __ModuleLoader__: { load: (entry) => { captured = entry } } })
  if (typeof captured?.meta !== 'function') fail('lib/client.js registered no meta() function')
  const css = captured.meta()?.stylesheets?.['src/client/styles.ts']?.text?.()
  if (typeof css !== 'string' || !css.includes('.dzp-shell')) {
    fail('lib/client.js meta.stylesheets["src/client/styles.ts"].text() did not return stylesheet text')
  }
  if (!clientCode.includes('require("zod")')) fail('lib/client.js must require("zod") from PLATFORM_MODULES')
  console.log(`verify: lib/client.js exposes meta.stylesheets (${css.length} bytes) and externalizes zod`)
}

const client = await import(pathToFileURL(join(ROOT, 'lib/client.js')).href).catch(() => undefined)
if (client !== undefined) fail('lib/client.js executed under Node — it must only register a browser factory')

const methods = TYPERT.invocations.map(invocation => `${invocation.namespace}/${invocation.method}`).sort()
console.log(`verify: ${service.name} registers ${methods.length} Remote methods`)
for (const method of methods) console.log(`  ${method}`)
console.log('verify: the harness loader accepted the published Typert manifest')
