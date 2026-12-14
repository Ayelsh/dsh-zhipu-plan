# zhipu-model-catalog Specification

## Purpose

定义本插件在 DSH `0.3.0-rc.1`（`pi-ai@1.9.0`）上的智谱模型路由与目录同步行为，确保内置目录升级与新模型发布不冲突、不会因上游移除旧模型 ID 导致模型静默退化，并完整保留用户自定义的模型配置。

## Requirements

### Requirement: 对齐 pi-ai 1.9.0 上游目录继承
对 DSH `0.3.0-rc.1` 内置 `pi-ai@1.9.0` 目录中已存在的智谱模型，插件 MUST 以最小覆盖方式声明（优先裸 `{ id }`，必要时仅覆盖差异字段），以保留上游目录提供的 `zaiToolStream`、`supportsStrictMode` 与图片缩放策略；同时 MUST NOT 冗余写入已成为 `pi-ai@1.8.0+` 默认值的 `compat.supportsDeveloperRole: false`。

#### Scenario: 同步 zai 路由保留完整内置模型家族
- **WHEN** 用户登录 Z.ai（`zai`）触发 `zai` 路由同步
- **THEN** 写入的 `models` 列表将 `glm-5.4` 置顶并包含上游 `zai` 目录的当前模型，且各条目完整继承上游 `zaiToolStream` 与图片缩放配置

### Requirement: 禁止写入上游已移除的悬空裸 ID
对任何在 `pi-ai@1.9.0` 对应路由目录中不存在或已被移除的模型 ID（如 `zai-coding-cn` 中已下线的旧模型），插件 MUST NOT 以裸 `{ id }` 写入 `models` 列表（避免无底座继承导致静默退化为非推理模型）：要么从默认发布清单中移除，要么完整声明其容量、模态、推理档位与 `compat` 字段。

#### Scenario: 同步 zai-coding-cn 路由不产生悬空裸 ID
- **WHEN** 用户登录 BigModel（`bigmodel`）触发 `zai-coding-cn` 路由同步
- **THEN** 写入的 `models` 列表不包含任何在 `pi-ai@1.9.0` `zai-coding-cn` 目录里不存在的裸 `{ id }` 条目，且 `glm-5.4`、`glm-5.3`、`glm-5.3-flash` 均正常保留推理能力

### Requirement: 对齐 ZCode 编码套餐上下文上限且允许用户覆盖
插件对 `glm-5.4` 与 `glm-5.3` 等模型的容量声明 MUST 明确处理 ZCode `rev 49+`（`contextWindow: 500,000`）与 `pi-ai@1.9.0`（`contextWindow: 1,000,000`）的规格差异：默认策略 MUST 在文档与配置中透明说明，且支持通过插件配置覆盖容量，避免请求因超窗被拒。

#### Scenario: 用户在设置中调整容量或自定义模型后不被覆盖
- **WHEN** 用户在「设置 → 模型」中自行添加了目录外模型，或设置了 profile 的 `displayName`、自定义 `headers` 或图片策略字段
- **THEN** 插件再次同步路由（重启或重新登录）时完整保留用户自定义模型与非插件自有字段，仅更新插件自有的 `apiKeyEnv` 与目录条目

### Requirement: 路由同步幂等且登出时清理
登录某部署时，插件 MUST 点亮对应部署的路由（`bigmodel` → `zai-coding-cn`，`zai` → `zai`）并熄灭另一部署路由；退出登录或凭据确认失效时，插件 MUST 清理其点亮的路由配置与对应凭据引用；当已存储配置与期望值无差异时，同步操作 MUST 跳过写入（零无谓 mutate）。

#### Scenario: 无漂移时不触发设置写入
- **WHEN** 插件启动且已登录账户对应的 `llm-pi-ai` 路由配置与期望一致
- **THEN** 路由同步不调用 `settings.mutate`，不产生无效的配置变更事件

#### Scenario: 退出登录清除路由与凭据
- **WHEN** 用户退出登录
- **THEN** 两个部署对应的 plan key 凭据引用与路由配置均被清理
