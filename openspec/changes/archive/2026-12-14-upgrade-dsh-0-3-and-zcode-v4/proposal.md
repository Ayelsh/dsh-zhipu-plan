# Proposal

## Why

DeepSeek Harness（DSH）已演进至 `v0.3.0-rc.1`（引入 `pi-ai@1.9.0`、原生 MCP 连接器 `dsh-mcp-manager`、volatile `web` 配置、React 19、前端 `meta.stylesheets` 与 `engines.dsh`），ZCode 上游也演进至 `v4.0.0`（rev 53，调整了 Start Plan 余额接口、新增个人加油包、对称化 Team Plan 密钥并完善 JWT/401 失效恢复）。继续沿用面向 DSH `0.2.0-rc.1` 的旧架构不仅会在 `0.3.0-rc.1` 引发模型目录退化（`zai-coding-cn` 已内置 `glm-5.4` 并移除了 8 个旧模型 ID），而且维护了过重的 1,741 行宿主服务、100ms 常驻轮询和手写短会话 MCP 客户端，同时存在若干已确认的文案与状态缺陷。现在以 DSH `0.3.0-rc.1` 为基线做一次系统性现代化升级，可同时完成缺陷止血、架构瘦身、ZCode 业务对齐以及原生 MCP 连接器与对话栏额度指示器的落地。

## What Changes

- **BREAKING** 最低兼容宿主基线提升至 `DSH >= 0.3.0-rc.1`（在 `package.json` 中显式声明 `engines.dsh`），不再为 `0.2.0-rc.1` 的非 volatile `web` 行保留 100ms 常驻 `setInterval` 轮询与 `configEditor.edit()` 重试状态机。
- **BREAKING** 智谱 MCP 能力（联网搜索、网页读取、GitHub 仓库阅读）从本插件自建短会话客户端与手工工具（`zhipu_web_search`、`zhipu_web_fetch`、`github_*` 及 `web` provider 注册）全面迁移至 **DSH 原生 MCP 连接器（`ctx.mcpManager.register`）**，支持 `${credential:<planKeyEnv>}` 凭据模板自动轮换、按需加载（`on-demand` / `eager`）与 DSH 连接器页统一状态观测；旧版 `web` 行残留指向仅保留一次性启动/卸载清理（走 volatile `settings.mutate('web', ...)`）。
- 对齐 `pi-ai@1.9.0` 模型目录与 DSH 0.3.0 路由机制：清理在 `zai-coding-cn` 目录中已被上游移除的裸 ID 防止其静默退化为非推理模型，优先复用上游 `glm-5.4` 目录继承（保留 `zaiToolStream` 与图片缩放），按需支持 ZCode 500k 上下文配置核对，并评估/落地独立路由同步避免卸载残留。
- 拆分 1,741 行 `ZhipuPlanService` 为薄 Facade + 模块化控制器（账号/凭据、监控/计费、模型路由同步、MCP 连接器管理、旧 `web` 清理），统一共享 wire/client 类型与 Zod Schema 源，并消除前端打包中冗余内联的 `zod`（改从 DSH 0.3.0 平台模块表解析）。
- 升级前端插件打包与运行时以符合 DSH 0.3.0 规范：通过 `meta.stylesheets` 托管样式、采用 `@deepseek-ai/dsh-client-ui-primitives/client` 规范导入、消除 React 19 StrictMode 反模式，并修复现存缺陷（`zhPrompt` 开关文案反向、`resetProcessingFiveHour`/`resetProcessingWeek` 缺失翻译键、`ResetDialog` 冗余定时器、`BackendSettings` 未登录提示死代码、`build.mjs` 扫描盲区）。
- 对齐 ZCode v4.0+ 核心业务契约：
  - Start Plan 额度切换至 `GET {zcodeApiOrigin}/api/v1/zcode-plan/billing/balance?app_version=...`；
  - 个人 Coding Plan 新增加油包（Booster Pack）余额与状态展示（`/api/biz/boosterPack/usage/remaining`、`/api/biz/boosterPack/products`）；
  - 对称化 `zai` 与 `bigmodel` 的 Team Plan 密钥解析，创建团队密钥时补充 `usageScene: 'CODING_PLAN'`，在账户页提供 `refreshCredential` 操作入口；
  - 对齐 Monitor 接口鉴权头语义，在用量页呈现已拉取的 `offPeakRate`（闲时占比）与 `totalCredits`，并接入官方 MCP 用量额度查询（`GET {zcodeApiOrigin}/api/v1/mcp/usage`）；
  - 建立 `zcodeJwt` + `accessToken` 过期检测与 401 业务撤销核验闭环，失效时原子清理派生凭据/路由并提示一键重新登录。
- 新增对话界面的轻量额度状态指示器：注册在 `conversation.input.right` 槽位（高 `order`，紧邻 `conversation.input.model` 模型选择器左侧），仅在当前会话所选模型路由属于智谱（`zai` / `zai-coding-cn`）且账号已登录时显示，复用共享客户端额度缓存，点击可弹出 portaled 详情浮层查看各额度桶、加油包与重置入口。

## Capabilities

### New Capabilities

- `zhipu-mcp-connector`: 通过 DSH 原生 `ctx.mcpManager` 管理智谱官方 Streamable-HTTP MCP 服务器（搜索、网页读取、zread），涵盖开关热启停、凭据模板绑定、按需加载、minimal 预设与双语提示词边界以及旧版 `web` 残留清理。
- `zhipu-model-catalog`: 面向 DSH 0.3.0（`pi-ai@1.9.0`）的智谱模型目录与路由同步契约，确保不破坏上游目录继承、不导致移除模型静默退化，且保留用户自定义模型与配置。
- `zhipu-plan-billing-and-auth`: 对齐 ZCode v4.0+ 的套餐凭据、Start Plan 余额、个人加油包、Team Plan 对称密钥解析、Monitor 指标与 MCP 额度、以及 Token 过期/401 自动失效恢复闭环。
- `composer-quota-indicator`: 对话输入栏模型选择器紧邻左侧的轻量智谱额度状态指示器与详情弹层，按当前会话所选模型路由动态显隐并共享额度状态。
- `dsh-0-3-plugin-platform`: 面向 DSH `0.3.0-rc.1` 的插件打包、样式生命周期（`meta.stylesheets`）、React 19 兼容、模块化宿主分解、单一 wire 契约源以及全量构建与 i18n 缺陷修复。

### Modified Capabilities

<!-- 主规格库 openspec/specs/ 当前为空（前序变更 add-zhipu-mcp-tools 尚未归档）；本变更以独立新能力规格定义目标态，并在 design.md 中记录对旧手写 MCP 工具链路的替代关系。 -->

## Impact

- **Host 代码（`src/host/`）**：拆分重构 `service.ts`；移除手写 `mcp.ts`、`web-search.ts`、`web-reader.ts`、`zread.ts`（由 `mcp-connector.ts` 接管）；更新 `models.ts`、`plan-key.ts`、`quota.ts`、`monitor.ts`、`record.ts`、`errors.ts`、`types.ts`，新增 `start-plan.ts`、`booster-pack.ts`、`token-health.ts`、`legacy-web-cleanup.ts`。
- **共享契约与 Wire（`src/shared/`、`src/wire/`）**：抽取共享类型与 Zod Schema，扩展 `zhipuPlan` Remote 契约（如 `boosterPack`、`startPlanBalance`、`mcpQuota`、账户过期状态与一键重登/刷新凭据调用）。
- **Client 代码（`src/client/`）**：重构 `index.tsx` 增加 `conversation.input.right` 槽位注册与共享客户端额度 Store；新增 `ComposerQuotaChip.tsx` 与 `quota-store.ts`；升级 `BackendSettings.tsx`（反映连接器实时状态与加载模式）、`PlanPanel.tsx`、`QuotaSection.tsx`、`PlanUsagePanel.tsx`、`locales.ts`、`styles.ts`。
- **包配置与构建验证（`package.json`、`cordis.patch.yml`、`scripts/`）**：新增 `engines.dsh: ">=0.3.0-rc.1"`，更新 `dsh.client.inject`；调整 `scripts/build.mjs`（外置 `zod`、输出 `meta.stylesheets`、补全所有 `.tsx` 样式与 i18n 扫描）与 `scripts/verify.mjs` / `logic-freeze.mjs` / 冒烟测试以适配 DSH `0.3.0-rc.1`。
- **运行时依赖与宿主 API**：依赖 DSH `0.3.0-rc.1` 提供的 `ctx.mcpManager`（可选）、`ctx.modelDirectories`（可选）、`ctx.settings`（含 volatile `web`）、`@deepseek-ai/dsh-client-ui-primitives/client` 及平台模块表内置 `zod`。
