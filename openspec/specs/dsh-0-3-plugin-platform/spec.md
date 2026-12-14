# dsh-0-3-plugin-platform Specification

## Purpose

使插件的清单元数据、打包产物、样式托管、React 19 运行时兼容、宿主模块分层、Wire 契约维护及静态构建门禁全面符合 DSH `0.3.0-rc.1` 平台规范，并修复当前已知的 UI、i18n 与门禁缺陷。

## Requirements

### Requirement: 声明 DSH 0.3.0-rc.1 兼容性并外部化平台模块
- `package.json` MUST 声明 `"engines": { "dsh": ">=0.3.0-rc.1" }` 作为宿主兼容性判定依据；
- 客户端构建产物 `lib/client.js` MUST 将 DSH `0.3.0-rc.1` 平台模块表已提供的 `zod` 声明为 external（不再把整份 Zod 打包进浏览器产物），并使用 `@deepseek-ai/dsh-client-ui-primitives/client` 规范导入 UI 原语；
- 构建产物校验 MUST 断言 `lib/client.js` 仅 `require` DSH `0.3.0-rc.1` `PLATFORM_MODULES` 集合内的模块。

#### Scenario: 客户端产物不内联 zod 且仅依赖平台模块
- **WHEN** 执行 `pnpm run build` 生成 `lib/client.js`
- **THEN** 产物中 `require("zod")` 指向宿主平台模块表（无内联 Zod 源码），且 `checkClientRequires` 校验通过

### Requirement: 样式通过 DSH 0.3.0 `meta.stylesheets` 托管
客户端产物注册向 `window.__ModuleLoader__.load({ id, factory, meta })` 暴露 `meta.stylesheets`，由 DSH 0.3.0 渲染器在插件挂载时安装样式、在插件禁用或热替换时卸载/替换样式；客户端 `apply()` 中 MUST NOT 再手工向 `document.head` 永久追加无法回收的 `<style>` 节点（离线预览脚本仍可独立消费同一份样式文本）。

#### Scenario: 插件禁用或热替换后无残留样式节点
- **WHEN** 在 DSH `0.3.0-rc.1` 中禁用或重载 `dsh-zhipu-plan`
- **THEN** 框架根据 `meta.stylesheets` 自动移除或替换对应 `<style data-plugin="dsh-zhipu-plan" data-path="...">` 节点，无泄漏样式

### Requirement: React 19 兼容与现存 UI/i18n 缺陷修复
- MUST 补充缺失的翻译键 `resetProcessingFiveHour` 与 `resetProcessingWeek`（中英文对齐），确保重置处理态不渲染原始键名；
- MUST 修正 `backendPromptLanguageHint` 中英文文案，使其准确表达 `zhPrompt: true` 为中文、`false` 为英文；
- MUST 移除 `PlanPanel` 在 `setResets` 状态更新函数内部触发 `setNotice` 的不纯副作用，改为在 state 变更计算后或独立 effect 中触发，满足 React 19 StrictMode 纯函数要求；
- MUST 移除 `ResetDialog` 中冗余的局部 1 秒 `setTick` 定时器，统一由共享时钟驱动倒计时；
- 所有 React 19 类型与 ref 回调写法 MUST 无 deprecation 或类型警告。

#### Scenario: 重置进行中显示本地化文案而非原始 key
- **WHEN** 5 小时或周额度重置处于 `processing` 状态
- **THEN** 界面渲染对应的中/英文处理中文案，而非 `resetProcessingFiveHour` 或 `resetProcessingWeek`

#### Scenario: StrictMode 双调用不产生异常通知或状态错乱
- **WHEN** 组件在 React 19 StrictMode 下挂载并触发状态更新
- **THEN** `setResets` updater 保持纯函数无副作用，完成通知准确触发一次

### Requirement: 宿主服务模块化分解与单一契约源
- 宿主层 MUST 将原 `service.ts` 中的职责拆分为高内聚子模块（账号与认证流、监控与计费读取、模型目录路由同步、原生 MCP 连接器协调、旧版 `web` 行一次性清理），`ZhipuPlanService` 仅作为薄 Facade 承接 Cordis 生命周期与 `@Remote` 方法转发；
- 宿主层 MUST 移除 100ms 常驻 `setInterval` 轮询器；
- 前后端共享的 Wire 类型与 Zod Schema MUST 收敛为单一真相源（Host `typert.js` 与 Client `typert-remote-client.js` 共享同一份 Schema 定义，client 侧直接复用共享类型而非手抄易漂移副本）。

#### Scenario: 单一契约源防止前后端字段漂移
- **WHEN** 新增或修改 `zhipuPlan` Remote 方法的参数或返回值字段
- **THEN** Host 类型、Client 类型与两端 Typert Zod Schema 同步反映变更，构建期契约校验覆盖全部 Remote 方法与客户端调用点

### Requirement: 全量静态构建门禁与 DSH 0.3.0 校验脚本
- `scripts/build.mjs` 的 `checkStyleClasses()` 与 `checkDictionaries()` MUST 扫描 `src/client/` 下的**全部** `.ts` / `.tsx` 文件（而非手工列举部分文件），并覆盖动态键引用（如三元表达式与配置表中的 `PlanLocaleKey`），确保无漏检的缺失样式类或缺失翻译键；
- `scripts/verify.mjs` 与 `scripts/client-smoke.mjs` MUST 适配 DSH `0.3.0-rc.1` 的模块表（含 `zod`）、`meta.stylesheets` 结构和 `/client` 导出路径，并同步更新 `scripts/logic-freeze.mjs` 基线以纳入新增能力而不弱化回归保护。

#### Scenario: 任意客户端文件引用未定义翻译键或样式类即构建失败
- **WHEN** `src/client/` 下任一组件（包括 `BackendSettings.tsx`、`ComposerQuotaChip.tsx`、`QuotaSection.tsx`）引用了未声明的样式类或翻译键
- **THEN** `pnpm run build` 立即失败并指明具体文件与缺失标识
