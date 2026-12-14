# Tasks

## 1. DSH 0.3.0 平台基线、单一契约源与现存缺陷修复

- [x] 1.1 在 `package.json` 中声明 `"engines": { "dsh": ">=0.3.0-rc.1" }`，并将客户端 UI 原语导入统一迁移至 `@deepseek-ai/dsh-client-ui-primitives/client`；运行 `pnpm run build` 验证模块依赖校验通过。
- [x] 1.2 升级 `scripts/build.mjs`：将 `'zod'` 与 `'@deepseek-ai/dsh-client-ui-primitives/client'` 纳入 `PLATFORM_MODULES` external，改写 `lib/client.js` 包装为 `window.__ModuleLoader__.load({ id, factory, meta })` 通过 `meta.stylesheets` 暴露 `STYLE_SHEET`，并移除 `src/client/index.tsx` 运行时 `ensureStyles()` 副作用（保持 `scripts/preview.mjs` 离线样式注入可用）；运行 `pnpm run build` 与 `pnpm run preview` 验证产物不再内联 Zod、导出合法 `meta.stylesheets` 且预览页样式完整。
- [x] 1.3 扩展 `scripts/build.mjs` 的 `checkStyleClasses()` 与 `checkDictionaries()` 递归扫描 `src/client/` 下全部 `.ts`/`.tsx` 文件（覆盖三元表达式与字典表键），同步更新 `scripts/client-smoke.mjs` 与 `scripts/verify.mjs` 适配 DSH `0.3.0-rc.1` 模块表与 `meta.stylesheets`；故意引入一处未定义键/类后确认构建报错，再恢复通过。
- [x] 1.4 建立单一契约源：新建 `src/shared/wire-types.ts` 统一导出 Host/Client 共享 DTO，抽取 `src/wire/schemas.js` 供 `src/wire/typert-host.js` 与 `src/wire/typert-remote-client.js` 复用（消除重复 Zod Schema），让 `src/host/types.ts` 与 `src/client/plan-types.ts` 仅 re-export 共享类型；运行 `pnpm run build` 与 `scripts/verify.mjs` 验证 `validateTypertManifest` 通过。
- [x] 1.5 修复已确认的前端缺陷：在 `src/client/locales.ts` 补齐 `resetProcessingFiveHour` / `resetProcessingWeek` 中英翻译并修正 `backendPromptLanguageHint` 反向文案；重构 `src/client/PlanPanel.tsx` 移除 `setResets` updater 内的 `setNotice` 副作用；移除 `src/client/QuotaSection.tsx` 中 `ResetDialog` 冗余的 1s `setTick` 定时器；同步更新 `scripts/logic-freeze.mjs` 并运行 `pnpm run logic-freeze` 与 `node scripts/render-smoke.mjs` 验证通过。

## 2. 宿主服务模块化重构与 `pi-ai@1.9.0` 模型目录对齐

- [x] 2.1 按 `design.md` D1 拆分 `src/host/service.ts` 为薄 Facade + `src/host/account-controller.ts`、`src/host/monitor-client.ts`、`src/host/model-route-sync.ts`、`src/host/legacy-web-cleanup.ts`；彻底移除 100ms 常驻 `bootstrapTimer` 与 `configEditor.edit()` 降级逻辑，改为启动/卸载时一次性经 volatile `settings.mutate('web', ...)` 清理旧版 `zhipu-web-search-prime` / `zhipu-web-reader` 残留；更新 `scripts/integration-smoke.mjs` 验证无残留轮询、旧 `web` 指针被一次性还原且他人指针不受影响。
- [x] 2.2 更新 `src/host/models.ts` 对齐 `pi-ai@1.9.0` 目录：`zai-coding-cn` 收敛为 `glm-5.4`、`glm-5.3`、`glm-5.3-flash`（移除 8 个已从上游下线的悬空裸 ID），`zai` 对齐上游 8 个内置模型并以 `glm-5.4` 置顶，移除冗余的 `compat.supportsDeveloperRole: false`，保留上游 `zaiToolStream` 与图片政策继承并支持可选 500k 上下文配置覆盖；编写离线断言脚本验证 `mergeRouteModels` 与 `profileDrifts` 不破坏用户自定义模型与非自有 profile 字段。

## 3. 对接 DSH 原生 MCP Connector（`ctx.mcpManager`）

- [x] 3.1 新建 `src/host/mcp-connector.ts`：通过作用域注入 `ctx.inject(['mcpManager'], ...)` 托管 `zhipu-web-search`、`zhipu-web-reader`、`zhipu-zread` 三个 `streamable-http` 服务器，绑定 `${credential:<planKeyEnv>}` 凭据模板，支持可配 `mcpApiOrigins` 与 volatile `mcpToolLoading`（默认 `'on-demand'`）；订阅 `loader/volatile-update`、`credentials/reference-updated`、`credentials/record-updated` 及登录/登出/部署切换实时重建或注销注册项，无 `mcpManager` 宿主单次告警并优雅降级；在 `scripts/integration-smoke.mjs` 中用假 `mcpManager` 验证注册、热切换、登出注销与降级分支全部通过。
- [x] 3.2 在 `src/host/mcp-connector.ts` 中实现 `minimal` 预设工具屏蔽（按固定按需加载器名与 `mcpManager.list()` 动态工具名调用 `agent.ctx.get('tools').restrict({ deny })`，监听 `mcp-manager/status` / `agent/created` / `agent/disposed` / `agent-preset/selected`）以及作用域感知的双语提示词（`order: 2050`，`text: ({ agent }) => ...` 对 minimal 返回空串、严格按 `zhPrompt` 选语言）；在集成冒烟中验证 minimal Agent 既看不到智谱 MCP 工具也收不到指引文本、非 minimal Agent 随 `zhPrompt` 立即切换中英文本。
- [x] 3.3 移除已淘汰的手写短会话客户端与包装工具文件（`src/host/mcp.ts`、`src/host/web-search.ts`、`src/host/web-reader.ts`、`src/host/zread.ts` 及旧 `scripts/mcp-smoke.mts`、`web-providers-smoke.mts`、`zread-smoke.mts`），暴露 `@Remote connectorStatus()` 并在 `src/wire/` 同步声明；升级 `src/client/BackendSettings.tsx` 展示真实账号就绪态告警（修复原 `ready` 死代码）、按需加载模式开关及三个智谱 MCP 服务器的实时连接状态；更新 `README.md` 对应章节并运行 `node scripts/render-smoke.mjs` 验证开关读写、未登录提示与状态展示正常。

## 4. 对齐 ZCode v4.0+ 计费、密钥对称化与 Token 失效恢复

- [x] 4.1 新建 `src/host/start-plan.ts`，对 `planKind === 'start-plan'` 切换为请求 `GET {zcodeApiOrigin}/api/v1/zcode-plan/billing/balance?app_version={zcodeAppVersion}` 并映射 `plans` 与 `balances` 至 `PlanQuotaSnapshot.startPlan`（同步投影 `primary`）；编写带 mock `fetch` 的离线测试验证多桶解析、空态与失败 stale 回退。
- [x] 4.2 新建 `src/host/booster-pack.ts` 与 `@Remote boosterPack(signal)`，为 `individual-coding-plan` 并行请求 `{bizOrigin}/api/biz/boosterPack/usage/remaining` 与 `/api/biz/boosterPack/products`（业务 `accessToken` 鉴权、按部署路由）；在 `src/client/QuotaSection.tsx` 渲染加油包余额卡片（无包或失败时非阻塞隐藏）；通过 mock 测试与 `render-smoke.mjs` 验证有包、无包与接口失败三种场景。
- [x] 4.3 更新 `src/host/plan-key.ts` 与 `src/host/record.ts`：对齐 BigModel 与 Z.ai 的 `team-coding-plan` 密钥解析（统一 `zcode-team-api-key`、`keyType: 2`、`usageScene: 'CODING_PLAN'`），保留组织/项目作用域元信息；在 `src/client/PlanPanel.tsx` 为已登录 Team 账户暴露「刷新凭据」按钮对接 `refreshCredential()`；通过离线 mock 测试验证双区 Team 请求体与刷新流程。
- [x] 4.4 对齐 Monitor 与官方 MCP 额度：将 `src/host/quota.ts` 与 `src/host/monitor.ts` 的 monitor 请求头改为裸 `authorization: <planKey>`；新增 `src/host/mcp-quota.ts` 与 `@Remote mcpQuota(signal)` 按 5 头契约查询 `GET {zcodeApiOrigin}/api/v1/mcp/usage`；在 `src/client/PlanUsagePanel.tsx` 补充展示 `credits.offPeakRate`、`credits.totalCredits` 与官方 MCP 总额度；通过离线 mock 与 `render-smoke.mjs` 验证鉴权头、新指标渲染与 MCP 额度失败降级。
- [x] 4.5 新建 `src/host/token-health.ts` 并接入 `account-controller.ts` 与 `monitor-client.ts`：启动与 `status()` 时同时校验 `zcodeJwt` 与 `accessToken` 的 `exp`，业务请求遇 401 或经同凭据只读 `customerInfo` 核验确认撤销后在串行队列内核对账号代次并原子清理派生凭据、模型路由与 MCP 注册，返回 `{ state: 'expired', account }`；在 `src/client/PlanPanel.tsx` 展示过期告警与一键「重新登录」按钮；编写离线测试覆盖启动过期、401 核验清理、并发新登录防误删与 5xx 不误登出。

## 5. 对话输入栏共享额度 Store 与轻量额度状态指示器

- [x] 5.1 新建 `src/client/quota-store.ts` 共享客户端 Store（`useSyncExternalStore`），统一管理 `status`、`quota`、`boosterPack`、`mcpQuota`、`resets` 与引用计数式轮询（仅存在活跃订阅者且 `!document.hidden` 时轮询），并将 `src/client/PlanPanel.tsx` 迁移至该 Store；编写离线测试验证多订阅者去重请求、后台标签页暂停轮询与跨视图状态同步。
- [x] 5.2 新建 `src/client/ComposerQuotaChip.tsx` 并在 `src/client/index.tsx` 中通过 `ctx.inject(['slots', 'modelDirectories'], ...)` 注册到 `conversation.input.right`（`order: 95`，紧邻 `conversation.input.model` 模型选择器左侧）：订阅当前会话 `directory.store`，仅在 `current?.provider` 为 `zai` 或 `zai-coding-cn` 且账号已登录/过期时渲染紧凑胶囊（余量百分比、色阶、重置机会标记、需重登警示），其余返回 `null`；点击胶囊通过 `createPortal(..., document.body)` 弹出详情浮层展示多桶额度、加油包、重置操作、刷新与跳转设置入口，支持 Escape 与外部点击关闭及焦点返回。
- [x] 5.3 在 `scripts/render-smoke.mjs` 中补充 JSDOM 场景测试：验证切换到 `zai-coding-cn`/`zai` 时胶囊显示、切换到 DeepSeek/未登录时返回 `null`、点击胶囊正确 portal 到 `document.body`、按 Escape 关闭并归还焦点，并更新 `scripts/preview.mjs` 预览与 `README.md` 功能说明。

## 6. 全链路构建、打包与 DSH 0.3.0-rc.1 集成验收

- [x] 6.1 执行完整离线验证流水线：`pnpm run build`、`pnpm run logic-freeze`、`pnpm run client-smoke`、`node scripts/integration-smoke.mjs`、`node scripts/render-smoke.mjs` 与 `pnpm run preview`，确认零错误且更新已提交产物 `lib/` 与 `README.md` 发布说明。
- [x] 6.2 针对 DSH `0.3.0-rc.1` 宿主执行 `node scripts/verify.mjs <dsh-0.3.0-checkout>` 与真实 tarball（`pnpm pack`）隔离 profile 端到端验证：确认 `engines.dsh` 通过、原生 MCP Connector 在 Connectors 页正常连接与按需加载、模型目录无退化、对话栏切换智谱/非智谱模型时模型选择器左侧额度胶囊显隐及浮层交互正常。

## Workflow follow-up

- 实施验收通过后，归档本次变更 `upgrade-dsh-0-3-and-zcode-v4` 并酌情一并归档已完成的前序变更 `add-zhipu-mcp-tools`，使 `openspec/specs/` 同步至最新主规格。
