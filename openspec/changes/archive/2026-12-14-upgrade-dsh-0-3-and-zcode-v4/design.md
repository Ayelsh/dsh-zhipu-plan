# Design

## Context

当前 `dsh-zhipu-plan`（v0.4.0）仍以 DSH `0.2.0-rc.1` 与早期 ZCode 契约为基线（动机详见 [proposal.md](./proposal.md)）。经实地核查上游 `deepseek-ai/deepseek-harness`（`v0.3.0-rc.1`）与 `zai-org/ZCode`（`v4.0.0` / `zcode-builtin.json` rev 53），约束如下：

- **DSH `0.3.0-rc.1` 宿主能力**：
  - `@deepseek-ai/dsh-mcp-manager` 提供 `ctx.mcpManager.register(name, registration)`，支持 `transport: 'streamable-http'`、`${credential:REF}` 凭据模板自动轮换与 `toolLoading: 'on-demand' | 'eager'`，返回同步 disposer；工具命名规范为 `mcp__<serverName>__<rawName>`（按需模式带 `mcp__<serverName>__load_tools`）。
  - `@deepseek-ai/dsh-web` 已将 `searchProvider` / `fetchProvider` 升级为 `.volatile()`，不再因修改 `web` 行而重挂载 `web` 服务。
  - `@deepseek-ai/dsh-llm-pi-ai` 升级至 `@earendil-works/pi-ai@1.9.0`：`zai-coding-cn` 内置目录为 `glm-5.3`、`glm-5.3-flash`、`glm-5.4`（移除了 8 个旧 ID），`zai` 内置目录为 `glm-4.7`、`glm-5-turbo`、`glm-5.2`、`glm-5.2-highspeed`、`glm-5.3`、`glm-5.3-flash`、`glm-5.3-highspeed`、`glm-5.4`；所有内置条目均带 `zaiToolStream: true`、`supportsStrictMode: true` 与图片缩放策略。
  - `@deepseek-ai/dsh-tools` 中 `restrict({ deny })` 已允许传入当前未提供的工具名，且支持 `ToolDefinition.guidance`。
  - 前端升级至 React 19；`PLATFORM_MODULES` 新增 `'zod'`；`window.__ModuleLoader__.load({ id, factory, meta })` 支持 `meta.stylesheets` 由框架托管 `<style>` 挂载与回收；UI 原语推荐从 `@deepseek-ai/dsh-client-ui-primitives/client` 导入。
  - 对话输入栏 `InputBar.tsx` 在 `.standardControls` 中先渲染 `conversation.input.right`（`list`, `scope: 'session'`），紧邻右侧渲染 `conversation.input.model`（模型选择器）；会话模型目录由 `ctx.modelDirectories.directoryFor(sessionId).store` 提供实时 `current: ModelSelection | null`。
- **ZCode `v4.0.0` 上游契约**：
  - Start Plan 余额接口已切换为 `GET {zcodeApiOrigin}/api/v1/zcode-plan/billing/balance?app_version=<version>`。
  - 个人 Coding Plan 新增加油包只读接口：`GET {bizOrigin}/api/biz/boosterPack/usage/remaining` 与 `/api/biz/boosterPack/products`（鉴权头为业务登录 `accessToken`）。
  - Team Plan 在 BigModel 与 Z.ai 全链路对称，创建团队 Key 需同时传 `keyType: 2` 与 `usageScene: 'CODING_PLAN'`。
  - Monitor 监控接口（`/api/monitor/*`）要求 `authorization: <planKey>`（不加 `Bearer` 前缀）；官方 Server MCP 额度接口为 `GET {zcodeApiOrigin}/api/v1/mcp/usage`（5 头契约：`Authorization`、`X-Bigmodel-Authorization`、`Bigmodel-Target-Type`、`Bigmodel-Organization`、`Bigmodel-Project`）。
  - Token 过期检测同时覆盖 `zcodeJwt` 与 `accessToken` 的 `exp`，业务接口 401/空 200/普通 403 经只读 `customerInfo` 核验后在串行队列内复核凭据再原子清理。

## Goals / Non-Goals

**Goals:**

- 以 DSH `0.3.0-rc.1` 为基线重构宿主为薄 Facade + 模块化控制器，消除 100ms 常驻轮询、手写短会话 MCP 客户端与四份平行类型/Schema 副本。
- 全面对接 DSH 原生 `ctx.mcpManager`，获得凭据模板轮换、按需加载与原生连接器观测能力，同时守住 minimal 预设隔离与作用域感知双语指引。
- 对齐 `pi-ai@1.9.0` 模型目录与 ZCode v4.0+ 计费/鉴权契约（Start Plan 余额、个人加油包、Team Plan 对称与刷新、Monitor/MCP 指标完整展示、Token 过期/401 自动恢复）。
- 在对话输入栏模型选择器紧邻左侧提供共享状态源、模型路由联动的轻量额度状态胶囊与门户化详情浮层。
- 全面适配 DSH 0.3.0 前端打包规范（`engines.dsh`、外置 `zod`、`meta.stylesheets`、React 19）并清零已发现的 UI/i18n/门禁缺陷。

**Non-Goals:**

- 不保留对 DSH `0.2.x` 的向后兼容分支（不再维护 `configEditor.edit()` 降级与旧式 `<style>` 手动 DOM 注入）。
- 不接入套餐购买、下单或收银台 WebView 支付流（仅提供只读余额/产品状态展示与官网跳转链接）。
- 不新增闲时套餐（Off-Peak Idle Plan）或极速卡（Highspeed Card）独立登录流（留作后续独立扩展；仅在现有用量统计中展示 `offPeakRate`）。
- 不把 Vision MCP 纳入本轮变更（GLM-5.4 / GLM-5.3-Flash 已原生支持图像输入）。

## Decisions

### D1. 宿主服务模块化分解与淘汰 100ms 常驻轮询

将原 1,741 行 `src/host/service.ts` 按正交职责拆分为 6 个模块：

```text
src/host/
  service.ts              -- 薄 Cordis Service + @Remote Facade（生命周期、事件转发）
  account-controller.ts   -- 登录流、凭据存储、Token 过期检查与 401 串行失效清理
  monitor-client.ts       -- Quota / StartPlan / BoosterPack / Usage / Reset / McpQuota 读取
  model-route-sync.ts     -- llm-pi-ai 路由幂等同步（依赖 models.ts）
  mcp-connector.ts        -- ctx.mcpManager 注册托管、minimal deny 与作用域感知双语指引
  legacy-web-cleanup.ts   -- 启动/卸载一次性 volatile settings.mutate('web') 清理旧残留
  start-plan.ts           -- /api/v1/zcode-plan/billing/balance 解析
  booster-pack.ts         -- /api/biz/boosterPack/* 解析
  mcp-quota.ts            -- /api/v1/mcp/usage 5 头鉴权读取
  token-health.ts         -- JWT/accessToken exp 校验与 customerInfo 只读 401 核验
```

- **理由**：当前 100ms `bootstrapTimer` 仅用于规避 DSH `0.2.0-rc.1` 非 volatile `web` 行的 HMR 嵌套事务报错。DSH `0.3.0-rc.1` 中 `web` 行已是 volatile，`legacy-web-cleanup.ts` 只需在 `[Service.init]` 中异步检查一次 `settings.describe()` 并对残留的 `zhipu-web-search-prime` / `zhipu-web-reader` 执行 `settings.mutate('web', ops)`，彻底移除常驻定时器与 `configEditor` 依赖。
- **替代方案**：继续在单文件内加功能 → 拒绝，文件将突破 2,500 行且状态交织难以单测。

### D2. 对接 DSH 原生 MCP 连接器（`ctx.mcpManager.register`）

移除 `src/host/mcp.ts`、`web-search.ts`、`web-reader.ts`、`zread.ts` 及自建 `web` provider 注册，由 `src/host/mcp-connector.ts` 统一对接 DSH 原生 MCP 管理器：

1. **服务器注册映射**：通过作用域注入 `ctx.inject(['mcpManager'], scope => ...)` 托管三个 Streamable-HTTP 服务器：
   - `zhipu-web-search`: `{mcpOrigin}/api/mcp/web_search_prime/mcp`（受 `search` 开关控制，默认 `true`）
   - `zhipu-web-reader`: `{mcpOrigin}/api/mcp/web_reader/mcp`（受 `reader` 开关控制，默认 `true`）
   - `zhipu-zread`: `{mcpOrigin}/api/mcp/zread/mcp`（受 `zread` 开关控制，默认 `false`）
2. **凭据绑定与登录态门控**：
   - 仅当存在已登录且未过期的账户，且 `planKind !== 'start-plan'`（或 Start Plan 确认可用）且对应 plan key 存在时才调用 `mcpManager.register(...)`；未登录/登出/失效时立即释放全部 disposer，避免 DSH Connectors 面板出现持续重连报错。
   - 每个注册项使用 `headers: { Authorization: 'Bearer ${credential:' + planKeyEnv + '}' }`（不传明文 Key），借助 `dsh-mcp-client` 自动响应凭据轮换；新增可配置 `mcpApiOrigins: { bigmodel, zai }`（默认均回落 `bigmodelApiOrigin`，便于国际区 MCP 端点独立配置）。
   - 新增 volatile 配置 `mcpToolLoading: z.union(['on-demand', 'eager']).default('on-demand').volatile()`，直传注册项 `toolLoading` 字段。
3. **minimal 预设隔离与作用域感知提示词**：
   - `minimal` 预设通过 `agent/created`、`agent/disposed`、`agent-preset/selected` 事件在 `agent.ctx.get('tools').restrict({ deny })` 中屏蔽本插件注册的三个服务器所暴露的全部工具名（结合 `mcpManager.list()` 已知工具名 + 固定按需加载器名 `mcp__zhipu-web-search__load_tools`、`mcp__zhipu-web-reader__load_tools`、`mcp__zhipu-zread__load_tools`，DSH 0.3.0 允许 `deny` 包含尚未挂载的工具名）。
   - 补充指引（说明查询聚焦与敏感词收窄、网页不可信边界、`owner/repo` 形态）通过 `ctx.systemPrompt.section` 在 `order: 2050` 注册，其 `text` 使用动态函数 `({ agent }) => ...`：若无已注册服务器或 `isMinimalAgent(agent)` 为真则返回空字符串，彻底杜绝 minimal Agent 提示词泄漏；语言严格以 `config.zhPrompt.get()` 控制（`true` 中文、`false` 英文）。
4. **设置页连接状态展示**：
   - 通过 `@Remote connectorStatus()`（读取 `mcpManager.list()` 过滤本插件三个服务器 + 当前账号就绪态）提供给「联网能力」页，替代此前永远为 `undefined` 的 `ready` 死代码。
- **替代方案**：保留自建 `mcp.ts` 短会话客户端与 `zhipu_web_search` 4 路扇出包装工具 → 按用户决定放弃，统一接入 DSH 原生 MCP Connector 以获得按需加载、长连接复用、凭据轮换与 Connectors 页原生集成；查询聚焦与多查询建议改由精简双语指引引导模型自行并行调用。

### D3. 对齐 `pi-ai@1.9.0` 的模型目录与路由同步

- **现状冲突**：`pi-ai@1.9.0` 已在 `zai` 与 `zai-coding-cn` 中内置 `glm-5.4`（含 `zaiToolStream: true`、`supportsStrictMode: true`、`inputLimits.images.resize`），但从 `zai-coding-cn` 移除了 8 个旧 ID。继续写入这 8 个裸 `{ id }` 会使其在 DSH 0.3.0 上无底座继承、静默退化为非推理模型。
- **决策**：
  - `PLUGIN_MODEL_ROUTES['zai-coding-cn']` 收敛为上游已支持的当前集合：`glm-5.4`、`glm-5.3`、`glm-5.3-flash`（全部以最小声明保留上游 `zaiToolStream` 与图片政策继承；若配置开启 ZCode 500k 保守上下文上限，则仅覆盖 `contextWindow: 500_000`）。
  - `PLUGIN_MODEL_ROUTES['zai']` 保持与上游 `zai.json` 对齐（`glm-5.4` 置顶，其余为上游实际存在的裸 `{ id }`：`glm-5.3`、`glm-5.3-flash`、`glm-5.3-highspeed`、`glm-5.2`、`glm-5.2-highspeed`、`glm-5-turbo`、`glm-4.7`）。
  - 彻底移除冗余的 `compat.supportsDeveloperRole: false`；`mergeRouteModels` 继续保留用户在「设置 → 模型」手工添加的任意额外模型及 profile 非自有字段。
- **替代方案**：在 `cordis.patch.yml` 中静态声明 `@deepseek-ai/dsh-llm-pi-ai/provider` 行 → 暂不采用。原因是该行属于静态组合层，无法根据登录态动态只点亮 `zai` 或 `zai-coding-cn` 并在登出时隐藏未认证路由；维持幂等 `settings.mutate('llm-pi-ai', ops)` 更贴合动态登录生命周期。

### D4. ZCode v4.0+ 计费、密钥对称化与 Token 失效闭环

1. **Start Plan 余额（`src/host/start-plan.ts`）**：
   - 请求 `GET {zcodeApiOrigin}/api/v1/zcode-plan/billing/balance?app_version={zcodeAppVersion}`，头带 `Authorization: Bearer {zcodeJwt}`；
   - 解析 `data.plans` 与 `data.balances`，将每个余额桶映射为标准 `PlanStartBalanceBucket`（含 `bucketId`、`showName`、`meter`、`totalUnits`、`remainingUnits`、`usedUnits`、`percentage`、`expiresAt`、`periodEnd`），挂载在 `PlanQuotaSnapshot.startPlan` 下（同时将主桶投影进 `primary` 供胶囊指示器统一读取）。
2. **个人加油包（`src/host/booster-pack.ts`）**：
   - 仅 `individual-coding-plan` 生效；并行请求 `{bizOrigin}/api/biz/boosterPack/usage/remaining` 与 `/api/biz/boosterPack/products`（头 `Authorization: {accessToken}`，BigModel 走 `bigmodelApiOrigin`，Z.ai 走 `zaiApiOrigin`）；
   - 暴露为 `@Remote boosterPack(signal)`，作为独立数据面（失败不影响主额度与用量渲染）。
3. **Team Plan 对称化与刷新**：
   - `plan-key.ts` 在 `team-coding-plan` 下对 `bigmodel` 与 `zai` 均使用 `name: 'zcode-team-api-key'`、`keyType: 2`、`usageScene: 'CODING_PLAN'`；
   - `record.ts` 保留当前 `organizationId` / `projectId` 作用域及可选组织名/项目名便于 UI 展示；前端账户卡为 Team 账户渲染「刷新凭据」按钮，直接调用已有 `@Remote refreshCredential()`。
4. **Monitor 鉴权头、遗漏指标与官方 MCP 额度**：
   - `quota.ts` 与 `monitor.ts` 的 monitor 请求头改为 `authorization: input.planKey`（移除 `Bearer ` 前缀，对齐 ZCode `createBigModelUsageHeaders`）；
   - `PlanUsagePanel` 补充渲染 `credits.offPeakRate`（闲时占比）与 `credits.totalCredits`（总积分）；
   - 新增 `src/host/mcp-quota.ts` 与 `@Remote mcpQuota(signal)` 读取 `GET {zcodeApiOrigin}/api/v1/mcp/usage`（严格按 ZCode 5 头契约发送，个人 `PERSONAL` / 团队 `TEAM` + 组织/项目头），失败静默返回 `undefined`。
5. **JWT + AccessToken 过期检测与 401 失效恢复（`src/host/token-health.ts`）**：
   - 启动及每次 `status()` 时解析 `zcodeJwt` 与 `accessToken` 的 `exp`（不透明无 `exp` 的 token 不误判）；确认过期后进入串行清理锁，比对当前记录的 `signedInAt` + `accountId`（防覆盖并发新登录），原子删除 plan key 凭据引用、同步清理 `llm-pi-ai` 路由、注销智谱 MCP 服务器，并返回 `{ state: 'expired', account }`（保留原 `deployment` 与 `planKind` 供前端一键重新登录）。
   - 业务接口（`/api/biz/*`、重置接口等）返回 HTTP 401 或 JSON `code === 401` 时进入同一清理流程；返回空正文 200 或普通 403 时，用同凭据裸 token 并发合并地请求一次 `customerInfo` 核验，仅明确 401 或 BigModel 零字节 200 注销语义才触发失效清理，网络/超时/5xx 绝不误登出。

### D5. 对话输入栏额度胶囊与共享客户端 Store

```text
  InputBar (.standardControls)
  +-------------------------------------------------------------------+
  |  [conversation.input.right]          | [conversation.input.model] |
  |   ...  [ Zhipu Quota Chip (ord 95) ] | [ GLM-5.4 (high)  v ]      |
  +--------------------------------------+----------------------------+
                     | click
                     v (createPortal -> document.body)
  +-------------------------------------------------------------------+
  |  Popover: 5h / Weekly / Tools / Booster Pack / Start Plan         |
  |           Reset opportunity + Refresh + Open Settings             |
  +-------------------------------------------------------------------+
```

- **槽位与依赖策略**：
  - 在 `src/client/index.tsx` 中用独立的作用域注入注册对话栏芯片：`ctx.inject(['slots', 'modelDirectories'], scope => { scope.slots.inject('conversation.input.right', () => scope.slots.register({ name: 'conversation.input.right', id: 'zhipu-plan-quota', order: 95, locale: NS, inject: ... }, ComposerQuotaChip)) })`。
  - 静态 `export const inject` 保持最小集合 `['slots', 'locale', 'remote', 'remote.settings']`，不把 `modelDirectories` 放进顶层 `inject`，保证在不含对话栏的精简壳中设置页仍能激活。
  - 在 `package.json` 的 `dsh.client.inject` 中保留必要依赖，若需声明式顺序可评估是否需要加入 `@deepseek-ai/dsh-client-ui-conversation` / `@deepseek-ai/dsh-client-ui-model-selection`（因使用 `ctx.inject` 软绑定，缺省时不会阻塞加载）。
- **模型路由判断**：订阅 `directory.store`（通过 `useSyncExternalStore`），读取 `snapshot.current?.provider`，判断 `provider === 'zai' || provider === 'zai-coding-cn'`；非智谱模型或未登录时直接返回 `null`。
- **共享客户端 Store（`src/client/quota-store.ts`）**：
  - 维护单例状态 `{ status, quota, boosterPack, mcpQuota, resets, refreshing, notice }` 与活跃订阅者计数 `subscriberCount`；
  - 仅当 `subscriberCount > 0 && !document.hidden` 时维持周期刷新（复用 5 分钟状态轮询与机会轮询），并监听 `visibilitychange`；
  - 设置页 `PlanPanel` 与所有会话的 `ComposerQuotaChip` 共用该 Store，手动刷新、重置完成、登录/登出或 Token 失效在所有视图实时同步。

### D6. DSH 0.3.0 前端规范、单一契约源与全量门禁

- **前端打包（`scripts/build.mjs`）**：
  - `PLATFORM_MODULES` 对齐 DSH `0.3.0-rc.1`，将 `'zod'` 纳入 external（大幅缩减 `lib/client.js` 体积）；
  - 所有 UI 原语导入迁移至 `@deepseek-ai/dsh-client-ui-primitives/client`（`PLATFORM_MODULES` 与外部模块表同时允许该 specifier）；
  - 包装器升级为 `window.__ModuleLoader__.load({ id, factory, meta })`，通过 `meta: () => ({ stylesheets: { 'src/client/styles.ts': { text: () => STYLE_SHEET } } })` 交由 DSH 0.3.0 渲染器自动安装与卸载样式，移除运行时 `ensureStyles()` DOM 副作用（`scripts/preview.mjs` 单独注入样式文本）。
- **单一契约源（`src/shared/wire-types.ts` + `src/wire/schemas.js`）**：
  - 将前后端共用的 Wire DTO 类型收敛至 `src/shared/wire-types.ts`，`src/host/types.ts` 与 `src/client/plan-types.ts` 均从其 re-export，消除字段漂移；
  - 将 `typert-host.js` 与 `typert-remote-client.js` 中重复的 170 行 Zod Schema 抽入 `src/wire/schemas.js` 共享，新增方法（`boosterPack`、`mcpQuota`、`connectorStatus`）及更新后的 `status`/`quota` 结构体仅维护一处 Schema。
- **全量构建门禁**：
  - `checkStyleClasses()` 与 `checkDictionaries()` 改为自动递归扫描 `src/client/` 下全部 `.ts` / `.tsx` 文件，同时识别 `t('key')`、三元键、以及 `PlanLocaleKey` 字符串字面量引用，彻底避免遗漏 `QuotaSection.tsx` / `BackendSettings.tsx` / `ComposerQuotaChip.tsx`；
  - `scripts/verify.mjs` 与 `scripts/client-smoke.mjs` 升级至 DSH `0.3.0-rc.1` 模块表（含 `zod`、`@deepseek-ai/dsh-client-ui-primitives/client`、`meta.stylesheets` 校验）并同步更新 `scripts/logic-freeze.mjs` 键表。

## Risks / Trade-offs

- **[原手写 `zhipu_web_search` 4 路并发扇出与内容过滤固定文案被上游 MCP 原始工具替代]** → 权衡：接入 DSH 原生 MCP Connector 带来按需加载、会话复用、凭据轮换与 Connectors 页原生集成的长期收益；对于查询聚焦、敏感词收窄、网页不可信边界与 `owner/repo` 要求，通过作用域感知的双语系统提示词段落进行补偿。
- **[部分老旧或国际区账号的 `monitor` 接口是否对裸 `authorization` 头与 `Bearer` 存在差异]** → 缓解：按 ZCode 最新已验证源码统一改为裸 `authorization: <planKey>`，并在验收阶段对 BigModel 与 Z.ai 两端实测确认；如某端存在特殊兼容需求可局限在单处构造函数中微调。
- **[`zai-coding-cn` 清理 8 个已从 `pi-ai@1.9.0` 移除的旧模型 ID 后，依赖这些旧 ID 的既有会话]** → 缓解：遵循 `mergeRouteModels` 既有语义，若用户曾在「设置 → 模型」中自行显式配置了完整模型条目则会保留；发布说明中提示 `pi-ai@1.9.0` 目录变化及旧会话切换至 `glm-5.4` / `glm-5.3` / `glm-5.3-flash`。
- **[`meta.stylesheets` 在非 DSH 0.3.0 壳或旧预览脚本中不生效]** → 缓解：`package.json` 明确声明 `engines.dsh: ">=0.3.0-rc.1"` 阻断旧宿主误装；离线 `scripts/preview.mjs` 与 `render-smoke.mjs` 主动调用模块 `meta().stylesheets` 安装样式，既验证 `meta` 契约又保持预览可用。
- **[`dsh-mcp-manager` 的工具名随上游 `tools/list` 变化可能导致 minimal deny 漏项]** → 缓解：同时 deny 固定按需加载器名（`mcp__zhipu-*__load_tools`）以及从 `mcpManager.list()` 动态观测到的全部已暴露工具名，并在 `mcp-manager/status` 事件变化时刷新活跃 minimal Agent 的限制集合。
- **[新增 Remote 方法导致手工维护的 `src/wire/` 与 `service.ts` 签名失步]** → 缓解：通过共享 `src/wire/schemas.js` 减半维护面，并在 `scripts/build.mjs` + `scripts/verify.mjs` 中校验所有 `@Remote` 方法、参数个数、客户端调用点与 DSH `0.3.0-rc.1` `validateTypertManifest`。

## Migration Plan

1. **前置归档（可选）**：建议在实施前或实施后将已完成的 `openspec/changes/add-zhipu-mcp-tools` 归档，保持 `openspec/changes/` 整洁。
2. **分阶段落地**：
   - 阶段 1：补齐 `engines.dsh`、单一契约源、现存 UI/i18n/React 19 缺陷修复与 `meta.stylesheets` + 外置 `zod` 构建升级；
   - 阶段 2：拆分 `service.ts`、落地 `legacy-web-cleanup.ts`、对齐 `pi-ai@1.9.0` `models.ts`、落地原生 `mcp-connector.ts`（并移除手写 MCP 客户端与旧工具）；
   - 阶段 3：落地 ZCode v4.0+ 计费与鉴权闭环（Start Plan 余额、个人加油包、Team Plan 对称与刷新、Monitor/MCP 额度、JWT+accessToken 过期与 401 核验恢复）；
   - 阶段 4：落地客户端共享 `quota-store.ts` 与对话栏 `ComposerQuotaChip`（`conversation.input.right`, `order: 95`），补齐全量冒烟测试与 DSH `0.3.0-rc.1` 实机验证。
3. **升级平滑度与回滚**：
   - 老版本用户升级后，插件首次启动自动清理 `web` 行中旧版残留的 `zhipu-web-search-prime` / `zhipu-web-reader` 指向；既有凭据记录 `zhipu-plan/account` 与 `DSH_ZHIPU_PLAN_KEY*` 保持格式向后兼容（仅新增可选字段，无强制重登，除非检测到 token 已过期）。
   - 若需回滚至 `v0.4.0`，卸载本版并重新安装 `v0.4.0` tarball 即可；原生 `mcpManager.register` 注册项随插件卸载自动销毁，无配置层残留。

## Open Questions

- **GLM-5.4 在编码套餐端点的实际 `contextWindow` 上限**：ZCode rev 49+ 写 `500,000`，而 `pi-ai@1.9.0` 写 `1,000,000`。设计中先以继承 `pi-ai@1.9.0` 目录为主并提供配置覆盖，待真机实测长上下文边界后决定默认是否显式覆盖为 `500,000`。
- **国际区（`api.z.ai`）官方 MCP 网关路径与 `zai` 域的一致性**：`mcpApiOrigins.zai` 保持可配置并默认回落已验证端点，待实际 `zai` 账号验证后更新默认值，不阻塞本轮实施。
- **是否同时在 DSH Plugins 页注册 `ctx.connectorAccounts`**：由于 `dsh-zhipu-plan` 已注册 `settings.section` 且 DSH `0.3.0-rc.1` 已自动在 Plugins 页挂载该设置入口，默认不重复注册 `connectorAccounts` 以免同一插件页出现两套账号卡片；若后续希望在 Plugins 列表行显示「已连接」徽标，可增量补充。
