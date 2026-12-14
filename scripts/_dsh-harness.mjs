/**
 * Locate DSH 0.3.0-rc.1 host/client packages and test dependencies (`react`,
 * `react-dom`, `jsdom`, `ui-theme`) from either a `deepseek-harness` checkout
 * or an installed DSH `app.asar` bundle.
 *
 * @module dsh-zhipu-plan/scripts/_dsh-harness
 */

import { execFileSync } from 'node:child_process'
import {
  existsSync, mkdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync,
} from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const CACHE_ROOT = join(ROOT, 'node_modules', '.dsh-harness')

const SEED_ASAR_PACKAGES = [
  '@deepseek-ai/cordis',
  '@deepseek-ai/cosmokit',
  '@deepseek-ai/schemastery',
  '@deepseek-ai/dsh-brand',
  '@deepseek-ai/dsh-error',
  '@deepseek-ai/dsh-util-values',
  '@deepseek-ai/dsh-timeout',
  '@deepseek-ai/dsh-scope',
  '@deepseek-ai/dsh-credentials',
  '@deepseek-ai/dsh-typert-protocol',
  '@deepseek-ai/dsh-typert-loader',
  '@deepseek-ai/dsh-client-ui-primitives',
  '@deepseek-ai/dsh-client-ui-theme',
  '@deepseek-ai/dsh-client-ui-react',
  '@deepseek-ai/dsh-client-modules',
  '@deepseek-ai/dsh-client-store',
  '@deepseek-ai/dsh-client-ui-slots',
  '@deepseek-ai/dsh-client-ui-model-selection',
  '@deepseek-ai/dsh-llm',
  '@deepseek-ai/dsh-llm-pi-ai',
  '@deepseek-ai/dsh-tools',
  '@deepseek-ai/dsh-mcp-client',
  '@deepseek-ai/dsh-mcp-manager',
  '@deepseek-ai/dsh-web',
  '@earendil-works/pi-ai',
  '@standard-schema/spec',
]

const DEFAULT_ASAR_CANDIDATES = [
  'D:/workspace/DSH/app/resources/app.asar',
  join(ROOT, '..', '..', 'DSH', 'app', 'resources', 'app.asar'),
]

function isCheckout(candidate) {
  return existsSync(join(candidate, 'package.json'))
    && existsSync(join(candidate, 'packages', 'typert', 'loader', 'lib', 'index.js'))
}

function asarPathFromCandidate(candidate) {
  if (!candidate) return undefined
  if (candidate.endsWith('app.asar') && existsSync(candidate)) return candidate
  const nested = join(candidate, 'resources', 'app.asar')
  if (existsSync(nested)) return nested
  return undefined
}

function findAsar(explicit) {
  const candidates = [
    asarPathFromCandidate(explicit),
    asarPathFromCandidate(process.env['DSH_APP_ASAR']),
    asarPathFromCandidate(process.env['DSH_HARNESS_ROOT']),
    ...DEFAULT_ASAR_CANDIDATES.filter(existsSync),
  ]
  return candidates.find(candidate => candidate !== undefined)
}

function extractAsarSubtree(asarBuf, dataOffset, node, destDir) {
  if (!node?.files) return
  mkdirSync(destDir, { recursive: true })
  for (const [name, child] of Object.entries(node.files)) {
    const outPath = join(destDir, name)
    if (child.files) {
      extractAsarSubtree(asarBuf, dataOffset, child, outPath)
    } else if (child.offset !== undefined) {
      const start = dataOffset + Number(child.offset)
      writeFileSync(outPath, asarBuf.subarray(start, start + child.size))
    }
  }
}

function unwrapReactChunk(source, replacements) {
  let body = source
    .replace(/^[\s\S]*?factory:\s*require\s*=>\s*\{/, '')
    .replace(/\}\s*\}\);\s*(?:\/\/#[^\n]*)?\s*$/, '')
  for (const [from, to] of Object.entries(replacements)) {
    body = body.replaceAll(from, to)
  }
  return `module.exports = (function() {\n${body}\n})();\n`
}

function ensureAsarExtracted(asarPath) {
  const stat = statSync(asarPath)
  const stampFile = join(CACHE_ROOT, '.extract-stamp')
  const stamp = `${asarPath}|${stat.size}|${Math.trunc(stat.mtimeMs)}|v3`
  if (existsSync(stampFile) && readFileSync(stampFile, 'utf8') === stamp) {
    return CACHE_ROOT
  }
  const buf = readFileSync(asarPath)
  const headerLen = buf.readUInt32LE(12)
  const header = JSON.parse(buf.subarray(16, 16 + headerLen).toString('utf8'))
  const dataOffset = 16 + ((headerLen + 3) & ~3)

  const nmRoot = join(CACHE_ROOT, 'node_modules')
  rmSync(nmRoot, { recursive: true, force: true })
  mkdirSync(nmRoot, { recursive: true })

  const dshNm = header.files?.dsh?.files?.node_modules
  const lookupNode = (specifier) => {
    let cur = dshNm
    for (const part of specifier.split('/')) cur = cur?.files?.[part]
    return cur
  }
  const queue = [...SEED_ASAR_PACKAGES]
  const seen = new Set()
  while (queue.length > 0) {
    const pkg = queue.shift()
    if (seen.has(pkg)) continue
    seen.add(pkg)
    const node = lookupNode(pkg)
    if (!node) continue
    const pkgRoot = join(nmRoot, ...pkg.split('/'))
    extractAsarSubtree(buf, dataOffset, node, pkgRoot)
    const pkgJsonPath = join(pkgRoot, 'package.json')
    if (existsSync(pkgJsonPath)) {
      try {
        const parsed = JSON.parse(readFileSync(pkgJsonPath, 'utf8'))
        for (const group of [parsed.dependencies, parsed.optionalDependencies, parsed.peerDependencies]) {
          if (!group || typeof group !== 'object') continue
          for (const dep of Object.keys(group)) {
            if (!seen.has(dep) && lookupNode(dep) !== undefined) queue.push(dep)
          }
        }
      } catch { /* ignore malformed package.json */ }
    }
  }

  // Materialize CJS React 19 shims from `@deepseek-ai/dsh-client-ui-react` so
  // esbuild and JSDOM scripts can bundle against the real DSH 0.3.0 React 19.
  const uiReactLib = join(nmRoot, '@deepseek-ai', 'dsh-client-ui-react', 'lib')
  const reactDir = join(nmRoot, 'react')
  const reactDomDir = join(nmRoot, 'react-dom')
  mkdirSync(reactDir, { recursive: true })
  mkdirSync(reactDomDir, { recursive: true })
  writeFileSync(join(reactDir, 'package.json'), JSON.stringify({
    name: 'react',
    version: '19.3.1',
    main: './index.cjs',
    exports: { '.': './index.cjs', './jsx-runtime': './jsx-runtime.cjs' },
  }, null, 2))
  writeFileSync(join(reactDomDir, 'package.json'), JSON.stringify({
    name: 'react-dom',
    version: '19.3.1',
    main: './index.cjs',
    exports: { '.': './index.cjs', './client': './client.cjs' },
  }, null, 2))
  writeFileSync(join(reactDir, 'rolldown-runtime.cjs'), unwrapReactChunk(
    readFileSync(join(uiReactLib, 'client.rolldown-runtime.js'), 'utf8'),
    {},
  ))
  writeFileSync(join(reactDir, 'index.cjs'), unwrapReactChunk(
    readFileSync(join(uiReactLib, 'client.react.js'), 'utf8'),
    { './client.rolldown-runtime.js': './rolldown-runtime.cjs' },
  ))
  writeFileSync(join(reactDir, 'jsx-runtime.cjs'), unwrapReactChunk(
    readFileSync(join(uiReactLib, 'client.react-jsx-runtime.js'), 'utf8'),
    { './client.rolldown-runtime.js': './rolldown-runtime.cjs' },
  ))
  writeFileSync(join(reactDomDir, 'index.cjs'), unwrapReactChunk(
    readFileSync(join(uiReactLib, 'client.react-dom.js'), 'utf8'),
    { './client.rolldown-runtime.js': '../react/rolldown-runtime.cjs', './client.react.js': 'react' },
  ))
  writeFileSync(join(reactDomDir, 'client.cjs'), unwrapReactChunk(
    readFileSync(join(uiReactLib, 'client.react-dom-client.js'), 'utf8'),
    {
      './client.rolldown-runtime.js': '../react/rolldown-runtime.cjs',
      './client.react.js': 'react',
      './client.react-dom.js': './index.cjs',
    },
  ))
  // Allow `react/rolldown-runtime.cjs` from `react-dom`
  writeFileSync(join(reactDir, 'package.json'), JSON.stringify({
    name: 'react',
    version: '19.3.1',
    main: './index.cjs',
    exports: {
      '.': './index.cjs',
      './jsx-runtime': './jsx-runtime.cjs',
      './rolldown-runtime.cjs': './rolldown-runtime.cjs',
    },
  }, null, 2))

  writeFileSync(stampFile, stamp)
  return CACHE_ROOT
}

function ensureJsdomInCache() {
  const jsdomDir = join(CACHE_ROOT, 'tools', 'node_modules', 'jsdom')
  if (existsSync(join(jsdomDir, 'package.json'))) return jsdomDir
  const toolsDir = join(CACHE_ROOT, 'tools')
  mkdirSync(toolsDir, { recursive: true })
  writeFileSync(join(toolsDir, 'package.json'), JSON.stringify({ name: 'dsh-harness-tools', private: true }))
  if (process.platform === 'win32') {
    execFileSync('cmd.exe', ['/c', 'npm', 'install', '--no-save', '--no-audit', '--no-fund', 'jsdom'], {
      cwd: toolsDir,
      stdio: 'inherit',
    })
  } else {
    execFileSync('npm', ['install', '--no-save', '--no-audit', '--no-fund', 'jsdom'], {
      cwd: toolsDir,
      stdio: 'inherit',
    })
  }
  return jsdomDir
}

/**
 * Resolve DSH 0.3.0-rc.1 paths from a source checkout or an installed `app.asar`.
 * @param explicit - optional CLI path argument (`process.argv[2]`).
 */
export function resolveDshHarness(explicit = process.argv[2]) {
  const checkoutCandidates = [
    explicit,
    process.env['DSH_HARNESS_ROOT'],
    join(ROOT, '..', '..', 'deepseek-harness'),
  ].filter(Boolean).map(p => resolve(p))

  const checkout = checkoutCandidates.find(isCheckout)
  if (checkout !== undefined) {
    const primPkg = join(checkout, 'packages/client/ui-primitives/package.json')
    const req = createRequire(primPkg)
    return {
      mode: 'checkout',
      root: checkout,
      packageDir: (specifier) => {
        const map = {
          '@deepseek-ai/cordis': 'vendor/cordis',
          '@deepseek-ai/schemastery': 'vendor/schemastery',
          '@deepseek-ai/dsh-credentials': 'packages/credentials/credentials',
          '@deepseek-ai/dsh-typert-protocol': 'packages/typert/protocol',
        }
        const rel = map[specifier]
        return rel === undefined ? undefined : join(checkout, rel)
      },
      typertLoaderPath: join(checkout, 'packages/typert/loader/lib/index.js'),
      uiPrimitivesDir: join(checkout, 'packages/client/ui-primitives'),
      uiThemeStylesDir: join(checkout, 'packages/client/ui-theme/src/styles'),
      resolveReact: () => ({
        react: req.resolve('react'),
        jsxRuntime: req.resolve('react/jsx-runtime'),
        reactDom: req.resolve('react-dom'),
        reactDomClient: req.resolve('react-dom/client'),
      }),
      loadJsdom: () => req('jsdom'),
    }
  }

  const asarPath = findAsar(explicit)
  if (asarPath === undefined) {
    throw new Error(
      `dsh-harness: neither a deepseek-harness checkout (${checkoutCandidates[0] ?? 'none'}) nor DSH app.asar was found. `
      + 'Pass a checkout path, set DSH_HARNESS_ROOT, or set DSH_APP_ASAR.',
    )
  }

  const extracted = ensureAsarExtracted(asarPath)
  const nm = join(extracted, 'node_modules')
  const req = createRequire(join(nm, '@deepseek-ai/dsh-client-ui-primitives/package.json'))
  return {
    mode: 'asar',
    root: extracted,
    asarPath,
    packageDir: (specifier) => join(nm, ...specifier.split('/')),
    typertLoaderPath: join(nm, '@deepseek-ai/dsh-typert-loader/lib/index.js'),
    uiPrimitivesDir: join(nm, '@deepseek-ai/dsh-client-ui-primitives'),
    uiThemeStylesDir: join(nm, '@deepseek-ai/dsh-client-ui-theme/src/styles'),
    resolveReact: () => ({
      react: join(nm, 'react/index.cjs'),
      jsxRuntime: join(nm, 'react/jsx-runtime.cjs'),
      reactDom: join(nm, 'react-dom/index.cjs'),
      reactDomClient: join(nm, 'react-dom/client.cjs'),
    }),
    loadJsdom: () => {
      try {
        return req('jsdom')
      } catch {
        const jsdomDir = ensureJsdomInCache()
        return createRequire(join(jsdomDir, 'package.json'))('jsdom')
      }
    },
  }
}

/**
 * Link the required `@deepseek-ai/*` host peers into `ROOT/node_modules/@deepseek-ai`
 * so Node ESM imports from `lib/index.js` and `scripts/integration-smoke.mjs` resolve.
 */
export function linkHostPeers(harness) {
  const scope = join(ROOT, 'node_modules', '@deepseek-ai')
  mkdirSync(scope, { recursive: true })
  const peers = [
    '@deepseek-ai/cordis',
    '@deepseek-ai/schemastery',
    '@deepseek-ai/dsh-credentials',
    '@deepseek-ai/dsh-typert-protocol',
  ]
  for (const specifier of peers) {
    const target = harness.packageDir(specifier)
    if (!target || !existsSync(join(target, 'package.json'))) {
      throw new Error(`dsh-harness: ${specifier} is missing at ${target}`)
    }
    const link = join(ROOT, 'node_modules', specifier)
    rmSync(link, { force: true, recursive: true })
    symlinkSync(target, link, process.platform === 'win32' ? 'junction' : 'dir')
  }
}
