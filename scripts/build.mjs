/**
 * Build the plugin's three shipped artifacts from source.
 *
 * - `lib/index.js` — the host half (ESM, Node): the `zhipuPlan` service. Every
 *   `@deepseek-ai/*` import stays external; the profile's module fallback links
 *   resolve them to the copies the running application already loaded, so the
 *   plugin shares the host's cordis, credential, and Typert instances instead
 *   of carrying its own.
 * - `lib/typert.js` — the host wire face, a copy of the generated Typert
 *   manifest with its `zod` schemas inlined, so the artifact stands alone.
 * - `lib/client.js` — the browser half in the module-table's lazy-CJS form:
 *   registering the factory and `meta.stylesheets` is the whole file's side
 *   effect, and `react`, `react/jsx-runtime`, `react-dom`, `zod`, and the UI
 *   primitives stay `require`s the shell's DSH 0.3.0 module table answers.
 *
 * The build then checks what the artifacts must be true of: the wrapper exists,
 * no unanswerable `require()` survived, every class and Remote method the
 * browser half names exists on the other side, both dictionaries carry the same
 * keys, and every Remote method the wire publishes is implemented by the
 * service it names. Each check fails the build with the offending name.
 *
 * @module dsh-zhipu-plan/scripts/build
 */

import { build } from 'esbuild'
import { readdirSync, readFileSync, rmSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const LIB = join(ROOT, 'lib')
const MANIFEST = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
const PACKAGE_NAME = MANIFEST.name

/** Module-table specifiers the DSH 0.3.0 shell answers for a dynamic bundle. */
const PLATFORM_MODULES = [
  'react', 'react/jsx-runtime', 'react-dom', 'react-dom/client', 'zod',
  '@deepseek-ai/cordis', '@deepseek-ai/dsh-client-store',
  '@deepseek-ai/dsh-client-ui-slots', '@deepseek-ai/dsh-client-ui-slots/client',
  '@deepseek-ai/dsh-client-ui-primitives/client', '@deepseek-ai/dsh-client-ui-dockkit',
]

/** Host packages resolved from the running application through the profile's module fallback links. */
const HOST_PEERS = '@deepseek-ai/*'

/**
 * Fail the build with one named defect.
 * @param message - what is wrong, naming the offending symbol.
 */
function fail(message) {
  throw new Error(`build: ${message}`)
}

/** One esbuild run, with the shared output settings. */
async function bundle(options) {
  await build({
    bundle: true,
    logLevel: 'warning',
    target: 'es2022',
    minify: false,
    ...options,
  })
}

/** Read one source file as UTF-8. */
function source(relative) {
  return readFileSync(join(ROOT, relative), 'utf8')
}

/** Assert the browser half only `require`s what the shell's module table answers. */
function checkClientRequires() {
  const text = source('lib/client.js')
  const requested = new Set(PLATFORM_MODULES)
  const offenders = new Set()
  for (const match of text.matchAll(/\brequire\(\s*"([^"]+)"\s*\)/gu)) {
    const specifier = match[1]
    if (!requested.has(specifier) && !specifier.startsWith('node:')) offenders.add(specifier)
  }
  if (offenders.size > 0) {
    fail(`lib/client.js keeps require() for ${[...offenders].sort().map(name => `"${name}"`).join(', ')} — `
      + 'the module table cannot answer those, so the bundle would throw at materialization')
  }
  if (!text.startsWith('window.__ModuleLoader__.load({')) {
    fail('lib/client.js does not begin with the module-table registration wrapper')
  }
  if (!text.includes('meta: () => ({ stylesheets:') || !text.trimEnd().endsWith('}) });')) {
    fail('lib/client.js does not expose meta.stylesheets in its module-table registration')
  }
  if (/ZodObject|zod\/v4/u.test(text)) {
    fail('lib/client.js appears to inline zod instead of requiring "zod" from PLATFORM_MODULES')
  }
}

/** Recursively list relative paths of `.ts` / `.tsx` files under `dir`. */
function listClientSources(dir = join(ROOT, 'src/client')) {
  const results = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) results.push(...listClientSources(full))
    else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
      results.push(relative(ROOT, full).replaceAll('\\', '/'))
    }
  }
  return results.sort()
}

/** Extract the first-argument expression for every `t(...)` call in source text. */
function extractTranslationFirstArgs(text) {
  const args = []
  for (const match of text.matchAll(/(?<![.\w$])(?:props\.)?t\(/gu)) {
    let index = match.index + match[0].length
    let depth = 1
    let inQuote = null
    let start = index
    while (index < text.length && depth > 0) {
      const ch = text[index]
      if (inQuote !== null) {
        if (ch === '\\') { index += 2; continue }
        if (ch === inQuote) inQuote = null
      } else {
        if (ch === '\'' || ch === '"' || ch === '`') inQuote = ch
        else if (ch === '(') depth += 1
        else if (ch === ')') {
          depth -= 1
          if (depth === 0) break
        } else if (ch === ',' && depth === 1) {
          break
        }
      }
      index += 1
    }
    args.push(text.slice(start, index))
  }
  return args
}

/** Assert every class name the markup uses is declared in the stylesheet. */
async function checkStyleClasses() {
  const { STYLE_CLASSES, STYLE_SHEET } = await import(pathToFileURL(join(ROOT, 'src/client/styles.ts')).href)
    .catch(() => fail('styles.ts must be loadable as a module'))
  const declared = new Set(STYLE_CLASSES)
  for (const file of listClientSources()) {
    if (file === 'src/client/styles.ts') continue
    const text = source(file).replace(/^import\s[^\n]*$/gmu, '')
    for (const match of text.matchAll(/\bstyles\.(\w+)|\bstyles\[['"](\w+)['"]\]/gu)) {
      const name = match[1] ?? match[2]
      if (!declared.has(name)) fail(`${file} names styles.${name}, which styles.ts does not declare`)
    }
  }
  for (const name of declared) {
    if (!STYLE_SHEET.includes(`.dzp-${name}`)) fail(`styles.ts declares "${name}" but the sheet has no .dzp-${name} rule`)
  }
}

/** Assert both dictionaries carry exactly the same keys, and that every key the page asks for exists. */
async function checkDictionaries() {
  const { zh, en } = await import(pathToFileURL(join(ROOT, 'src/client/locales.ts')).href)
  const chinese = Object.keys(zh).sort()
  const english = Object.keys(en).sort()
  const missing = chinese.filter(key => !(key in en))
  const extra = english.filter(key => !(key in zh))
  if (missing.length > 0 || extra.length > 0) {
    fail(`locales.ts dictionaries differ: missing in en: ${missing.join(', ') || 'none'}; missing in zh: ${extra.join(', ') || 'none'}`)
  }
  if (chinese.length === 0) fail('locales.ts declares no copy')
  // Scan every client `.ts`/`.tsx` file for `t(...)` calls (including ternaries)
  // and dictionary table keys (`PlanLocaleKey` tables, `label`/`hint`/`labelLong` entries).
  const missingByFile = []
  for (const file of listClientSources()) {
    if (file === 'src/client/locales.ts') continue
    const text = source(file)
    const keys = new Set()
    for (const expr of extractTranslationFirstArgs(text)) {
      const cleaned = expr
        .replace(/(?:===|!==|==|!=)\s*['"][^'"]*['"]/gu, '')
        .replace(/['"][^'"]*['"]\s*(?:===|!==|==|!=)/gu, '')
      for (const literal of cleaned.matchAll(/['"]([A-Za-z][\w]*)['"]/gu)) {
        keys.add(literal[1])
      }
    }
    for (const propMatch of text.matchAll(/\b(?:label|hint|labelLong)\s*[:=]\s*['"]([A-Za-z][\w]*)['"]/gu)) {
      keys.add(propMatch[1])
    }
    for (const recordMatch of text.matchAll(/Record<[^,>]+,\s*PlanLocaleKey>\s*=\s*\{([^}]+)\}/gu)) {
      for (const literal of recordMatch[1].matchAll(/:\s*['"]([A-Za-z][\w]*)['"]/gu)) {
        keys.add(literal[1])
      }
    }
    for (const typedMatch of text.matchAll(/:\s*(?:readonly\s+)?PlanLocaleKey\s*=\s*['"]([A-Za-z][\w]*)['"]/gu)) {
      keys.add(typedMatch[1])
    }
    for (const key of keys) {
      if (!(key in zh)) missingByFile.push(`${file}:${key}`)
    }
  }
  if (missingByFile.length > 0) {
    fail(`the page asks for dictionary keys that locales.ts does not declare: ${missingByFile.sort().join(', ')}`)
  }
}

/**
 * Assert the wire and the service agree, in both directions: every Remote
 * method the manifest publishes is one the service source declares, and every
 * method the browser half calls is published.
 *
 * The service module itself is not imported here: its `@deepseek-ai/*` imports
 * resolve in the running application, not in this build tree. The declaration
 * scan is the stronger check anyway — it ties the published table to the
 * source that implements it, so editing one without the other fails the build.
 */
async function checkWireContract() {
  const { TYPERT } = await import(pathToFileURL(join(LIB, 'typert.js')).href)
  if (TYPERT.package !== PACKAGE_NAME) {
    fail(`lib/typert.js publishes package ${JSON.stringify(TYPERT.package)}, not ${JSON.stringify(PACKAGE_NAME)}`)
  }
  const published = new Set(TYPERT.invocations.map(invocation => invocation.method))
  const declared = new Set()
  const text = source('src/host/service.ts')
  for (const match of text.matchAll(/@Remote(?:\(\s*['"](\w+)['"]\s*\))?\s+(?:async\s+)?(\w+)\s*\(/gu)) {
    declared.add(match[1] ?? match[2])
  }
  const unpublished = [...declared].filter(method => !published.has(method))
  const unimplemented = [...published].filter(method => !declared.has(method))
  if (unpublished.length > 0) {
    fail(`the service declares @Remote ${unpublished.join(', ')}, which the published wire omits — regenerate it from the service's types`)
  }
  if (unimplemented.length > 0) {
    fail(`the wire publishes ${unimplemented.join(', ')}, which the service no longer declares`)
  }
  const remote = (await import(pathToFileURL(join(ROOT, 'src/wire/typert-remote-client.js')).href)).default
  const clientMethods = new Set(remote.descriptors.map(descriptor => descriptor.method))
  for (const method of clientMethods) {
    if (!published.has(method)) fail(`the browser contribution declares zhipuPlan/${method}, which the host wire omits`)
  }
  for (const match of source('src/client/index.tsx').matchAll(/planNamespace\(ctx\)\.(\w+)\(/gu)) {
    if (!published.has(match[1])) fail(`src/client/index.tsx calls zhipuPlan/${match[1]}, which the wire does not publish`)
  }
}

rmSync(LIB, { recursive: true, force: true })

await bundle({
  entryPoints: [join(ROOT, 'src/host/index.ts')],
  outfile: join(LIB, 'index.js'),
  format: 'esm',
  platform: 'node',
  external: [HOST_PEERS],
})

await bundle({
  entryPoints: [join(ROOT, 'src/wire/typert-host.js')],
  outfile: join(LIB, 'typert.js'),
  format: 'esm',
  platform: 'node',
  // The loader imports this face inside the running application, where the
  // schema library resolves through the profile's module fallback links; only
  // the browser half, which cannot resolve anything but the module table,
  // carries its own copy.
  external: ['zod'],
})

const { STYLE_SHEET } = await import(pathToFileURL(join(ROOT, 'src/client/styles.ts')).href)
  .catch(() => fail('styles.ts must be loadable as a module'))

await bundle({
  entryPoints: [join(ROOT, 'src/client/index.tsx')],
  outfile: join(LIB, 'client.js'),
  format: 'cjs',
  platform: 'browser',
  jsx: 'automatic',
  external: PLATFORM_MODULES,
  banner: {
    js: `window.__ModuleLoader__.load({ id: ${JSON.stringify(PACKAGE_NAME)}, factory: (require) => {\n`
      + 'var module = { exports: {} }; var exports = module.exports;',
  },
  footer: {
    js: `\nreturn module.exports; }, meta: () => ({ stylesheets: { 'src/client/styles.ts': { text: () => ${JSON.stringify(STYLE_SHEET)} } } }) });`,
  },
})

await checkClientRequires()
await checkStyleClasses()
await checkDictionaries()
await checkWireContract()

console.log(`build: ${PACKAGE_NAME} — host, wire, and browser artifacts written to lib/`)
