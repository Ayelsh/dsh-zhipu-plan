/**
 * Offline assertions for `src/host/models.ts` against `@earendil-works/pi-ai@1.9.0`:
 * verifies route alignment, zero dropped dangling IDs, zero redundant
 * `supportsDeveloperRole`, preservation of custom user models and non-owned
 * profile fields, idempotent drift detection, and optional 500k context cap.
 *
 * @module dsh-zhipu-plan/scripts/model-catalog-smoke
 */

import { MODELS } from '../node_modules/.dsh-harness/node_modules/@earendil-works/pi-ai/dist/models.generated.js'
import {
  PLUGIN_MODEL_ROUTES,
  ZCODE_COMPACT_CONTEXT_WINDOW,
  mergeRouteModels,
  profileDrifts,
  routeCatalogEntries,
  routeProfileValue,
} from '../src/host/models.ts'

let failures = 0
function check(name, ok, extra) {
  if (ok) console.log(`PASS ${name}`)
  else {
    failures += 1
    console.error(`FAIL ${name}${extra === undefined ? '' : ` :: ${JSON.stringify(extra)}`}`)
  }
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

// 1. zai-coding-cn converges to the exact 3 pi-ai@1.9.0 models with glm-5.4 first.
const cnIds = PLUGIN_MODEL_ROUTES['zai-coding-cn'].map(m => m.id)
check('zai-coding-cn aligned to 3 upstream pi-ai@1.9.0 models', same(cnIds, ['glm-5.4', 'glm-5.3', 'glm-5.3-flash']), cnIds)
for (const entry of PLUGIN_MODEL_ROUTES['zai-coding-cn']) {
  const upstream = MODELS['zai-coding-cn'][entry.id]
  check(`zai-coding-cn/${entry.id} exists in pi-ai@1.9.0`, upstream !== undefined && upstream.compat?.zaiToolStream === true)
  check(`zai-coding-cn/${entry.id} has no redundant supportsDeveloperRole`, entry.compat?.supportsDeveloperRole === undefined)
}

// 2. zai aligns to all 8 upstream pi-ai@1.9.0 models with glm-5.4 first.
const zaiIds = PLUGIN_MODEL_ROUTES.zai.map(m => m.id)
check('zai aligned to 8 upstream pi-ai@1.9.0 models with glm-5.4 first',
  same(zaiIds, ['glm-5.4', 'glm-5.3', 'glm-5.3-flash', 'glm-5.3-highspeed', 'glm-5.2', 'glm-5.2-highspeed', 'glm-5-turbo', 'glm-4.7']),
  zaiIds)
for (const entry of PLUGIN_MODEL_ROUTES.zai) {
  const upstream = MODELS.zai[entry.id]
  check(`zai/${entry.id} exists in pi-ai@1.9.0`, upstream !== undefined && upstream.compat?.zaiToolStream === true)
  check(`zai/${entry.id} has no redundant supportsDeveloperRole`, entry.compat?.supportsDeveloperRole === undefined)
}

// 3. mergeRouteModels preserves user-defined custom models and deduplicates extras without losing fields.
const userCustom = { id: 'custom-glm-experimental', name: 'My Custom', contextWindow: 128_000, headers: { 'X-Custom': '1' } }
const legacyStale = { id: 'glm-5.4', contextWindow: 200_000, compat: { supportsDeveloperRole: false } }
const merged = mergeRouteModels([userCustom, legacyStale, { ...userCustom }], 'zai-coding-cn')
check('mergeRouteModels places owned entries first followed by unique user custom models',
  same(merged.map(m => m.id), ['glm-5.4', 'glm-5.3', 'glm-5.3-flash', 'custom-glm-experimental']),
  merged)
check('mergeRouteModels preserves custom fields intact', same(merged[3], userCustom), merged[3])

// 4. routeProfileValue and profileDrifts preserve non-owned profile fields and recognize schemastery absentish fields.
const initialProfile = routeProfileValue(
  {
    displayName: 'My Zhipu Profile',
    baseUrl: 'https://proxy.example.com/v4',
    headers: { 'X-Tenant': 'team-a' },
    models: [userCustom],
  },
  'DSH_ZHIPU_PLAN_KEY',
  'zai-coding-cn',
)
check('routeProfileValue keeps displayName, baseUrl, and custom headers',
  initialProfile.displayName === 'My Zhipu Profile'
  && initialProfile.baseUrl === 'https://proxy.example.com/v4'
  && same(initialProfile.headers, { 'X-Tenant': 'team-a' }),
  initialProfile)

// Simulate schemastery materializing empty compat/input objects and nulls on stored entries.
const materializedProfile = {
  ...initialProfile,
  models: initialProfile.models.map(entry => (
    entry.id === 'custom-glm-experimental' ? entry : { ...entry, compat: {}, input: [], reasoningEfforts: {} }
  )),
}
check('profileDrifts treats matching profile with schemastery defaults as non-drifting',
  profileDrifts(materializedProfile, 'DSH_ZHIPU_PLAN_KEY', 'zai-coding-cn') === false)

// Changing apiKeyEnv or dropping an owned model must trigger drift.
check('profileDrifts detects apiKeyEnv change',
  profileDrifts({ ...materializedProfile, apiKeyEnv: 'OTHER_KEY' }, 'DSH_ZHIPU_PLAN_KEY', 'zai-coding-cn') === true)

// 5. Optional 500k compactContextWindow override works cleanly without stripping upstream zaiToolStream / image policy.
const compactEntries = routeCatalogEntries('zai', { compactContextWindow: true })
check('compactContextWindow caps 1M models to 500,000 while keeping smaller models bare',
  compactEntries.find(e => e.id === 'glm-5.4')?.contextWindow === ZCODE_COMPACT_CONTEXT_WINDOW
  && compactEntries.find(e => e.id === 'glm-5.3-flash')?.contextWindow === ZCODE_COMPACT_CONTEXT_WINDOW
  && compactEntries.find(e => e.id === 'glm-4.7')?.contextWindow === undefined
  && compactEntries.find(e => e.id === 'glm-5-turbo')?.contextWindow === undefined,
  compactEntries)
check('profileDrifts detects mismatch when compactContextWindow toggles',
  profileDrifts(materializedProfile, 'DSH_ZHIPU_PLAN_KEY', 'zai-coding-cn', { compactContextWindow: true }) === true)

if (failures > 0) {
  console.error(`\nMODEL CATALOG SMOKE FAILED: ${failures} check(s)`)
  process.exitCode = 1
} else {
  console.log('\nMODEL CATALOG SMOKE OK')
}
