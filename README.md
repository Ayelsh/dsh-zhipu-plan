# dsh-zhipu-plan

Zhipu coding-plan sign-in, plan quota, and server-side usage for DeepSeek Harness, shipped as an out-of-tree profile **bundle**. Nothing in the application is patched: the plugin installs into a profile, adds its own Settings page, and registers the coding-plan credential the shipped `zai` provider routes read.

## What it adds

- **Settings → 智谱套餐 (Zhipu plan)**, contributed by this package's browser half (`src/client/`), alongside the **Composer Quota Indicator** (`conversation.input.right`, `order: 95`) sharing a single `PlanQuotaStore` (`src/client/quota-store.ts`). The Settings page is two views behind a glass tab bar — **联网能力** (what this plugin can do) and **套餐账户** (the account it does it for) — because they are separate subjects, and stacking them made one long page out of two. A view mounts the first time it is chosen and stays mounted while hidden, so a running read or a scrolled table survives the trip to the other view; the bar follows the fluid-interface rules (the selection pill travels from where it already is rather than cross-fading, the press is answered on pointer-down, and the view settles in from the value already on screen). The account view and Composer popover expose ZCode v4.0+ surfaces:
  - **剩余额度 & Start Plan / 加油包** — supports standard Coding Plan buckets (`5小时` / `周度` / `MCP 工具`), **Start Plan** balance buckets (`GET /api/v1/zcode-plan/billing/balance`), and **Coding Booster Pack** remaining balance cards (`@Remote boosterPack`, hidden gracefully when none are held).
  - **可重置额度** — a dialog listing each bucket's remaining share and the resets the deployment has granted, with countdown to expiry and two-step confirmation inside the Composer popover.
  - **用量趋势 & 官方 MCP 额度** — server-side model and tool totals, activity, cache health (`cacheHitRate`, `offPeakRate`, `totalCredits`), decode speed, official Server MCP Quota (`@Remote mcpQuota`, `GET /api/v1/mcp/usage`), and account subscriptions, over a 7-day, 30-day, or all-time window. Every window owns its read and aborts superseded requests cleanly.
  - **Sign-in, Team scope & Token Health** — sign-in against either deployment (`Z.ai` international or `BigModel` mainland) for Individual, **Team** (Unified `zcode-team-api-key` + organization/project scope display + in-page **刷新凭据 / Refresh credential** button), and **Start** plans; startup & runtime token health monitoring (`src/host/token-health.ts`) detects expired JWT/access tokens or revoked credentials via readonly `customerInfo` verification, atomically cleans up derived keys/routes/MCP registrations without losing sign-in state context, and offers a one-click **重新登录 / Re-sign in** action on both Settings and the Composer popover.
- **Composer Quota Indicator (`conversation.input.right`, `order: 95`)**: soft-injected into `modelDirectories` so Settings never blocks if Composer slots are absent. Renders a compact status capsule immediately left of the conversation model selector *only* when the session selects a `zai` or `zai-coding-cn` model and an account is signed in/expired; clicking portals a detailed breakdown + reset/refresh/Settings shortcut (`openSection('zhipu-plan')`) directly to `document.body`, closing on `Escape` (restoring focus) or outside click. Background polling pauses automatically when no active consumer retains polling or when `document.hidden === true`.
- **The `zhipuPlan` Remote namespace (15 methods)** behind that page (`status`, `connectorStatus`, `beginLogin`, `loginState`, `cancelLogin`, `logout`, `refreshCredential`, `quota`, `boosterPack`, `mcpQuota`, `usage`, `resetStatus`, `useReset`, `requestResetOpportunity`, `markResetHistoryRead`). The application's own Remote assembly only mounts the namespaces it was built with, so this plugin mounts its own contribution at activation (see `src/wire/`).
- **GLM models usable after sign-in.** The service writes the signed-in deployment's provider route into the shipped `llm-pi-ai` entry's settings document — the same document the Models page edits — and clears both routes on sign-out: `zai-coding-cn` reads `DSH_ZHIPU_PLAN_KEY`, `zai` reads `DSH_ZHIPU_PLAN_KEY_ZAI`. The models each route serves come from this plugin's own catalog (`src/host/models.ts`), which the same sync restates over the installed pi-ai data — so a model Zhipu launches after the application build ships with this plugin instead of waiting on the application (glm-5.4 ships this release); see [Model catalog and thinking parameters](#model-catalog-and-thinking-parameters). The matching deployment's models resolve in the picker; the other deployment's provider stays dormant, and a request to it fails loud about the missing credential rather than reaching the wrong endpoint. The bundle patch stays insert-only: a patch row overriding another bundle's row would outlive this bundle and keep the plugin manager from uninstalling it. Because the routes live in the profile's own patch layer, uninstalling a signed-in account leaves them (and the stored plan key) in place; remove them in **Settings → Models** if you want the models gone too.

- **Zhipu-backed web search, page reading, and GitHub documentation managed through DSH native MCP (`ctx.mcpManager`).** The signed-in coding-plan credential powers three Streamable-HTTP MCP servers using DSH's native `${credential:<planKeyEnv>}` secret template binding (no plaintext key stored in registrations, automatic credential rotation) and built-in `web_search` / `web_fetch` stay untouched:
  - `zhipu-web-search` (`{mcpOrigin}/api/mcp/web_search_prime/mcp`, controlled by **search**, default **on**);
  - `zhipu-web-reader` (`{mcpOrigin}/api/mcp/web_reader/mcp`, controlled by **reader**, default **on**);
  - `zhipu-zread` (`{mcpOrigin}/api/mcp/zread/mcp`, controlled by **zread**, default **off**);
  - **mcpToolLoading** (default `'on-demand'`, switchable to `'eager'`) controls whether DSH loads schemas on demand via `load_tools` or preloads them eagerly;
  - **zhPrompt** (default **off**) selects Chinese (`true`) or English (`false`) for the scope-aware prompt guidance (`order: 2050`), while `minimal`-preset agents receive neither Zhipu MCP tools (denied via `tools.restrict`) nor Zhipu prompt guidance.

  All five volatile switches live on the `zhipu-plan` settings row and can be toggled live on **Settings → 智谱套餐 → 联网能力**, which also displays real account readiness alerts and live server connection statuses via `@Remote zhipuPlan/connectorStatus`.

- **The built-in `web` row is never rewritten.** Legacy residue (`zhipu-web-search-prime` / `zhipu-web-reader`) left by pre-0.3 builds is cleaned once via volatile `settings.mutate('web', ...)` on startup and unload (zero `configEditor.edit()` fallback and zero 100ms polling timer), leaving foreign provider pointers untouched.

The authorization seam (`@deepseek-ai/dsh-authorization`) and native MCP manager (`@deepseek-ai/dsh-mcp-manager`) are provided by DSH `>=0.3.0-rc.1`; this plugin declares `"engines": { "dsh": ">=0.3.0-rc.1" }`.

### How quota resets work

Resets are **granted by the deployment, not bought by a button**. Two things happen on their own:

- The reset status is re-read every five minutes, so a reset the deployment hands out appears by itself — the badge next to 剩余额度 counts them and counts down to the earliest expiry.
- When none is on hand, the page repeats ZCode's eligibility request (`POST /api/v1/coding-plan/reset/opportunity`) on the deployment's own terms: at most once every five minutes, and at the instant a refusal named. That request is what makes the deployment consider the account; it is never a control the user presses.

Spending one is the only manual step, and it goes through the dialog. The deployment confirms it — the window stays `processing` until the status reports the new `usedAt`, so a stale read cannot make a spent reset look available again. This is the same mechanism ZCode uses (`packages/ui/src/lib/codingPlanQuotaResetCoordinator.ts`, `packages/services/src/usage-stats/providers/bigmodelUsageQuotaProvider.ts` in that repository).

`pnpm run preview` writes the page with fixture data to `preview/plan-page.html` — signed in in both languages, the reset dialog, the waiting and signed-out screens, a window being read, a read that failed, and the all-time window — in both themes, so the layout can be reviewed without installing anything. `preview/plan-page-dark.html` is the same page against the dark theme; `scripts/preview-shots.mjs` photographs the scenes into `preview/shots/` when a browser is available.

## Install

### Plugin market (one click)

The plugin is listed in the [dsh-market](https://github.com/dsh-market/dsh-market) catalog. Open **Settings → Plugin Market**, search for **Zhipu** (or 智谱), and press **Install** — the market installs the prebuilt release tarball below, so nothing is built locally. A profile without the market installs it first (`dsh plugin --profile <profile> add dshmarket`, then restart the host).

### Prebuilt tarball

Every release carries the same version-free asset name, so this address always resolves to the newest release:

<https://github.com/Ayelsh/dsh-zhipu-plan/releases/latest/download/dsh-zhipu-plan.tgz>

```sh
# Desktop: Settings → Plugins accepts this address in the install field.
# CLI (for a CLI-owned profile such as `dsh web`):
dsh plugin --profile <profile> add https://github.com/Ayelsh/dsh-zhipu-plan/releases/latest/download/dsh-zhipu-plan.tgz
```

The asset is the packed package: `lib/index.js`, `lib/typert.js`, `lib/client.js`, `cordis.patch.yml`, `package.json`, `README.md`, and the preview page.

### From source

```sh
dsh plugin --profile <profile> add github:Ayelsh/dsh-zhipu-plan
```

A source install packs the repository exactly as it is. The build artifacts — `lib/index.js`, `lib/typert.js`, `lib/client.js` — are committed, so the installed package carries them and no build script runs on your machine. Nothing in `src/` is compiled at install time; the market still prefers the prebuilt tarball above because a source checkout is slower to download than the release asset.

The Host restarts the affected plugin graph; a full application restart is the reliable way to pick up a newly installed bundle. Then open **Settings → 智谱套餐**, choose the deployment and plan kind, and sign in.

**Install from the tarball, not from this directory.** A local folder installed as a dependency becomes a `link:` to wherever it sits, and both Node and the harness resolve a linked package by its real path. The harness routes bare `@deepseek-ai/*` requests to the running installation only for importers under `$DSH_HOME/profiles`, so a linked folder anywhere else — `G:\dsh-build\dist\dsh-zhipu-plan`, a checkout, a desktop — cannot resolve `@deepseek-ai/cordis` and fails to load with `failed to import`. A tarball is unpacked *into* the profile, which is why it works. Copying the folder into `$DSH_HOME/profiles/<profile>/node_modules/` also works, because then it is under the profiles tree, but nothing manages that copy.

To remove it, uninstall the bundle the same way (`remove dsh-zhipu-plan`), which also drops its patch layer.

## Build

```sh
pnpm install
pnpm run build      # writes lib/index.js, lib/typert.js, lib/client.js
pnpm run verify     # build, then the artifact, dictionary, and Remote checks
pnpm run preview    # writes preview/plan-page.html and preview/plan-page-dark.html
node scripts/preview-shots.mjs   # optional: photographs both pages into preview/shots
pnpm pack           # writes dsh-zhipu-plan-<version>.tgz
```

Offline smokes verify the build, Cordis host lifecycle, model catalog, and JSDOM UI rendering (pass a harness checkout or `DSH_HARNESS_ROOT` / `DSH_APP_ASAR` when outside standard paths):

```sh
node scripts/integration-smoke.mjs    # host service, mcpManager registration, minimal isolation, volatile cleanup
node scripts/model-catalog-smoke.mjs  # pi-ai@1.9.0 route alignment, drift & custom model preservation
node scripts/zcode-v4-billing-smoke.mjs # ZCode v4.0+ Team/Start/Booster/MCP Quota & Token Health checks
node scripts/quota-store-smoke.mjs    # shared PlanQuotaStore dedup, ref-count & visibilitychange polling gate
node scripts/render-smoke.mjs         # Settings tabs, switches, ZCode v4 surfaces & Composer chip in JSDOM
```

`scripts/integration-smoke.mjs` builds a real `Context` with fake host services (`mcpManager`, `tools`, `systemPrompt`, `agents`, volatile `settings`) and verifies native MCP registrations, `on-demand`/`eager` rebuilding, minimal-preset deny and prompt isolation, zero polling timers, and volatile `web` row cleanup. `scripts/render-smoke.mjs` bundles the real React 19 components against DSH `/client` primitives/theme, mounts `SettingsTabs` + `ComposerQuotaChip` in JSDOM, and drives all five switches, readiness alerts, MCP status rows, ZCode v4 billing panels, and Composer chip + portal popover lifecycles.

`lib/` is committed, because a source install packs only git-tracked files: `pnpm run build` refreshes it after a source change and `prepack` rebuilds it before `pnpm pack`, so a release never packs stale artifacts — commit the rebuilt `lib/` with the source change that caused it. The release asset is that tarball renamed to the version-free `dsh-zhipu-plan.tgz`, which is what keeps the `releases/latest/download/dsh-zhipu-plan.tgz` address stable across versions.

The build runs esbuild directly rather than the repository's client preset, because this package is built outside that repository; it then checks the artifacts it produced: the browser bundle only `require`s specifiers the shell's module table answers, every class name the markup uses exists in the injected stylesheet, both dictionaries carry the same keys, and every Remote method the published wire and the service source name exist on both sides. `pnpm run verify` adds the regression gates: `logic-freeze` pins the dictionary, logic identifiers, poll timings, and host reset request a presentation-only change must not move, `client-smoke` materializes the browser bundle against the shell's module table, and the harness loader must accept the published Typert manifest.

## Layout

| Path | Role |
|---|---|
| `src/host/` | The `zhipuPlan` service: relay sign-in, plan-credential resolution, monitor and reset reads. Ported from the in-tree package of the same shape. |
| `src/wire/` | The generated Typert faces. `typert-host.js` is the manifest `@deepseek-ai/dsh-typert-loader` registers from any mounted package exporting `./typert`; `typert-remote-client.js` is the browser contribution this plugin mounts through `ctx.remote.$mount`. |
| `src/client/` | The Settings page: the two-view shell, the capability switches, and the plan page. |
| `lib/` | Committed build output: `index.js` (host), `typert.js` (wire face), `client.js` (browser). Written by `pnpm run build`; never edited by hand. |
| `cordis.patch.yml` | The bundle layer: this plugin, insert-only. |
| `scripts/` | The build, the artifact/regression gates, and the offline smokes and preview harness. |
| `openspec/` | The change that added the Zhipu MCP tools, its specs, and the real-host e2e evidence. |

### Why the wire faces are copied rather than generated here

The repository's Typert generator analyzes a `ts.Program` over the whole workspace, which an out-of-tree package does not have. These two files are its output for this service, with the package name updated; `pnpm run build` fails if they and `src/host/service.ts` ever disagree about which methods are Remote.

## Model catalog and thinking parameters

The GLM models a picker offers come from the pi-ai data files the **application** ships — a snapshot of the coding plans as of that build. A model Zhipu launches afterwards appears nowhere, and the settings document cannot introduce one piecemeal: `modelOverrides` reshapes an installed id but cannot add one, and an entry beside `models` is refused. So this plugin owns a catalog (`src/host/models.ts`) and restates it into the lit route's profile — the `models` list, which replaces what the route serves — alongside the credential reference, on every route sync (plugin start, sign-in, sign-out).

The workflow for a model the application does not know yet:

1. Declare the entry in `src/host/models.ts`. An id the installed catalog knows needs only `{ id }`; a brand-new id must carry the whole entry (`name`, `contextWindow`, `maxTokens`, `input`, `reasoningEfforts`, `compat`), because nothing sits under it to inherit — and an entry without `reasoningEfforts` resolves as a *non-reasoning* model.
2. Set `reasoningEfforts` — the thinking parameters this plugin exists to make configurable. Keys are pi-ai's levels (`off minimal low medium high xhigh max`); values are the wire strings sent as `reasoning_effort`. An undeclared level sends no effort field (dispatch falls back to the model's default thinking); `off` dispatches `thinking: { type: 'disabled' }`; `false` disables reasoning for the model outright.
3. Bump the version, `pnpm run verify`, `pnpm pack`, then tag and release. The next sync publishes the list.

Sync semantics: the plugin restates only what it owns. A user's hand-declared models ride along in stored order; a profile's other fields (display name, headers, capacities) are never touched; and a model a newer release drops from the catalog is *not* removed from settings — delete it on the Models page if you want it gone. glm-5.4 ships in both routes as of this release (1M context, 131,072 output, vision, `low`/`high`/`max` efforts), mirrored from glm-5.3's entry; Zhipu's launch note quotes the open-platform spec (200,000 / 64,000) — if your endpoint enforces those caps, edit the two numbers in `models.ts`.

One limit: `compat.zaiToolStream` (streamed tool-call arguments) is withheld by `llm-pi-ai`'s settings schema — only its own shipped catalog data can set it — so a model this catalog declares runs tools without streamed arguments. That costs first-token latency on large tool calls and nothing else.

## Runtime dependencies

The host half imports `@deepseek-ai/cordis`, `@deepseek-ai/dsh-authorization`, `@deepseek-ai/dsh-credentials`, `@deepseek-ai/dsh-settings`, `@deepseek-ai/dsh-typert-protocol`, `@deepseek-ai/schemastery`, and `zod`. All of them are part of the installed application's own dependency closure, and the profile's module fallback links resolve them to the copies the running process already loaded — so the plugin shares the host's service instances instead of carrying a second copy. The package therefore declares no dependencies; installing it downloads nothing but the tarball.

The browser half resolves `react`, `react/jsx-runtime`, `react-dom`, `react-dom/client`, `zod`, and `@deepseek-ai/dsh-client-ui-primitives/client` from the shell's module table (with CSS stylesheets served declaratively via `meta.stylesheets`) and bundles everything else.

## Notes and limits

- Sign-in goes through the ZCode authorization relay (`zcode.z.ai`) using that product's client identity. This is a personal local build; the relay's deployment can change without notice, and the addresses are configuration rather than code (`Config` fields on the `zhipu-plan` row).
- The plan quota, usage, and reset calls read and write the Zhipu account itself: spending a reset is a real change to the account and is confirmed before it is sent.
- The plan API key the sign-in resolves is stored in the harness credential store under the deployment's own reference: `DSH_ZHIPU_PLAN_KEY` for the BigModel mainland deployment, `DSH_ZHIPU_PLAN_KEY_ZAI` for the Z.ai international deployment. A `zai` provider route configured by hand in **Settings → Models** would store its own key under `ZAI_API_KEY` and take precedence for that route.
- Native Zhipu MCP tools (`zhipu-web-search`, `zhipu-web-reader`, `zhipu-zread`) reuse that deployment plan-key reference via `${credential:<planKeyEnv>}` on DSH's native `mcpManager` (`@deepseek-ai/dsh-mcp-manager`) and add **no new credential reference and no new dependency**. Their configurable endpoints default to `bigmodelApiOrigin` (`https://open.bigmodel.cn`) unless customized via `mcpApiOrigins`.
- The host half also reads the settings service, so the profile must mount `@deepseek-ai/dsh-settings-file` (every shipped app bundle does).
- The application-usage tab of the original in-tree page (local session statistics) is not part of this plugin.
## License and attribution

MIT — see [LICENSE](./LICENSE) and [NOTICE](./NOTICE).

- The host modules under src/host/ and the generated wire modules under src/wire/ are derived from the in-tree \@deepseek-ai/dsh-zhipu-plan\ package of DeepSeek Harness (MIT, Copyright (c) 2026 DeepSeek); `reset.ts` and `service.ts` were carried over and then extended.
- Sign-in and quota polling talk to the ZCode authorization relay, an undocumented third-party contract observed from ZCode (Apache-2.0, Copyright 2026 Z.AI Co., Ltd) and rebuilt here; no ZCode source is copied into this project.

This plugin is **not** authored by, affiliated with, or endorsed by Z.AI / Zhipu or DeepSeek. The relay mints tokens under ZCode's own client identity, so using this plugin may conflict with the Z.ai terms of service and Z.ai may revoke access at any time. Every relay origin is a configuration field so the dependency can be repointed or removed. "Z.ai", "Zhipu", "BigModel", "GLM" and "ZCode" are trademarks of their respective owners, used here only descriptively.
