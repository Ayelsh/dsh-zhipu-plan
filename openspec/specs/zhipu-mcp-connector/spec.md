# zhipu-mcp-connector Specification

## Purpose

通过 DSH 原生 MCP 管理器托管智谱官方 Streamable-HTTP MCP 服务器（联网搜索、网页读取、GitHub 仓库阅读），实现凭据模板绑定、按需加载、开关热启停、minimal 预设隔离、双语使用引导以及旧版内置 `web` 行残留的一次性清理。

## Requirements

### Requirement: 智谱官方 MCP 服务器由 DSH 原生 MCP 管理器托管
插件 MUST 通过宿主提供的原生 MCP 管理器注册智谱官方 Streamable-HTTP MCP 服务器，替代手工维护的短会话 HTTP 客户端与自建附加工具：
- `zhipu-web-search` → `{mcpOrigin}/api/mcp/web_search_prime/mcp`
- `zhipu-web-reader` → `{mcpOrigin}/api/mcp/web_reader/mcp`
- `zhipu-zread` → `{mcpOrigin}/api/mcp/zread/mcp`

每个注册项 MUST 使用 `${credential:<planKeyEnv>}` 凭据模板注入 `Authorization: Bearer ...` 头（不得在配置或注册项中写入明文密钥），并 MUST 随对应 volatile 开关（`search`、`reader`、`zread`）与账号登录态动态注册或注销。当宿主未挂载 MCP 管理器时，插件 MUST 记录单次告警并静默降级，MUST NOT 阻断账号登录与额度查询。

#### Scenario: 已登录且开关开启时注册原生 MCP 服务器
- **WHEN** 用户已登录智谱套餐且 `search` 与 `reader` 开关为 true、`zread` 为 false
- **THEN** 宿主 MCP 管理器中存在 `zhipu-web-search` 与 `zhipu-web-reader` 两个注册服务器（`zhipu-zread` 未注册），两者均使用当前部署对应的 `${credential:<planKeyEnv>}` 模板，并在 DSH 原生 MCP 状态视图中可见

#### Scenario: 未登录或退出登录时注销服务器
- **WHEN** 当前无已登录智谱账号，或用户执行退出登录
- **THEN** 所有由本插件注册的智谱 MCP 服务器均被注销，不留下反复失败重连的服务器实例

#### Scenario: 切换部署区域时更新凭据模板与端点
- **WHEN** 用户从 `bigmodel` 切换登录至 `zai`（或反向切换）
- **THEN** 已开启的智谱 MCP 服务器自动重建注册项，指向新部署对应的凭据模板与配置的 MCP 端点来源

#### Scenario: 无 MCP 管理器组合优雅降级
- **WHEN** 插件运行在未挂载 MCP 管理器的精简/headless 宿主组合中
- **THEN** 插件输出单次告警日志，跳过 MCP 服务器注册，其余账号与模型路由能力正常运行

### Requirement: 支持按需加载模式与独立 MCP 端点配置
插件 MUST 提供 volatile 配置字段控制原生 MCP 服务器的工具加载模式（`mcpToolLoading: 'on-demand' | 'eager'`，默认 `'on-demand'`），并在配置中预留按部署可覆盖的 MCP 端点来源（默认回落至对应部署的 `bigmodelApiOrigin` / 配置值）。修改 `mcpToolLoading` 或启停开关后，插件 MUST 无需重启即刷新受影响的 MCP 服务器注册。

#### Scenario: 默认按需加载减少上下文占用
- **WHEN** 插件以默认配置启用智谱 MCP 服务器
- **THEN** 注册项以 `toolLoading: 'on-demand'` 挂载，避免在未使用时将全部 MCP 工具 schema 注入每轮对话

#### Scenario: 热切换为 eager 加载模式
- **WHEN** 用户在设置中将加载模式从 `on-demand` 切换为 `eager`
- **THEN** 已注册的智谱 MCP 服务器在无重启前提下重建为 `eager` 模式

### Requirement: 联网能力设置页反映真实就绪态与连接器状态
设置页「联网能力」视图 MUST 展示各开关（`search`、`reader`、`zread`、`zhPrompt`、`mcpToolLoading`）的实时值、当前账号就绪状态（未登录时 MUST 显示明确提示而非隐藏），以及各已注册智谱 MCP 服务器的连接状态摘要（如已连接、连接中、未登录、异常原因）。

#### Scenario: 未登录时展示就绪告警
- **WHEN** 用户尚未登录智谱套餐并打开「联网能力」标签页
- **THEN** 页面明确提示尚未登录智谱套餐、智谱 MCP 工具暂不可用，并提供快捷前往「套餐账户」登录的引导

#### Scenario: 已登录且开关开启时展示连接器状态
- **WHEN** 用户已登录并开启 `zhipu-web-search`
- **THEN** 页面展示该服务器的实时连接状态（来自宿主 MCP 管理器状态）

### Requirement: minimal 预设隔离与作用域感知的双语提示词引导
对运行在 `minimal` 预设下的 Agent，插件 MUST 屏蔽本插件注册的智谱 MCP 服务器暴露的工具（含按需加载器工具）。配套的智谱使用指引（提示单次查询聚焦、敏感词过滤处理、`owner/repo` 形态要求及外部网页不可信边界）MUST 仅在目标 Agent 实际可见对应 MCP 工具时注入，MUST NOT 泄漏给 `minimal` 预设 Agent；且文案语言 MUST 严格遵循 `zhPrompt`（`true` 为中文、`false` 为英文），前端开关说明文案 MUST 与此语义完全一致。

#### Scenario: minimal 预设 Agent 不收到工具与提示词
- **WHEN** `zhipu-web-search` 已挂载且某会话运行在 `minimal` 预设下
- **THEN** 该 Agent 的可见工具列表不包含智谱 MCP 工具，且其系统提示词中不包含本插件的智谱工具指引段落

#### Scenario: 切换 zhPrompt 开关与文案一致
- **WHEN** 用户开启「使用中文提示词」（`zhPrompt: true`）
- **THEN** 开关说明明确标注「开启使用中文，关闭使用英文」，且注入给模型的指引文本立即切换为中文；关闭时切换为英文

### Requirement: 内置 web 行不改写且旧版残留一次性清理
插件 MUST NOT 注册自建 `web` 搜索/读取 provider，MUST NOT 将内置 `web` 行的 `searchProvider` / `fetchProvider` 指向智谱。对升级前旧版本插件遗留在 profile `web` 行中的 `zhipu-web-search-prime` 或 `zhipu-web-reader` 指向，插件 MUST 在启动时通过 DSH 0.3.0 的 volatile `settings.mutate('web', ...)` 执行一次性清理并还原为继承值，MUST NOT 改动指向其他第三方 provider 的配置，且 MUST NOT 保留常驻高频轮询定时器。

#### Scenario: 清理旧版 web 行残留指向
- **WHEN** profile 的 `web` 设置行残留 `searchProvider: 'zhipu-web-search-prime'` 或 `fetchProvider: 'zhipu-web-reader'`
- **THEN** 插件启动时一次性将其 unset 还原为继承默认值，之后不再周期性轮询 `web` 行

#### Scenario: 保留他人自定义 web provider
- **WHEN** profile 的 `web` 设置行指向非本插件的自定义 provider
- **THEN** 插件不修改该设置键
