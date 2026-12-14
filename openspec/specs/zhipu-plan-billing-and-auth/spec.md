# zhipu-plan-billing-and-auth Specification

## Purpose

对齐 ZCode v4.0+ 的智谱套餐鉴权、密钥解析、额度查询与计费数据契约，补齐 Start Plan 余额接口、个人套餐加油包、Team Plan 双区对称密钥解析与刷新、Monitor/官方 MCP 用量完整呈现，以及 Token 过期与 401 失效自动恢复闭环。

## Requirements

### Requirement: Start Plan 使用新版余额接口查询额度
当已登录账户的 `planKind` 为 `start-plan` 时，插件 MUST 请求 `GET {zcodeApiOrigin}/api/v1/zcode-plan/billing/balance?app_version=<version>`（携带 ZCode JWT 鉴权），而非旧版 `/api/monitor/usage/quota/limit`；插件 MUST 将响应中的 `plans` 与 `balances` 映射为统一的额度快照结构，展示各桶剩余额度、单位、周期及到期时间。

#### Scenario: Start Plan 正常获取多桶余额
- **WHEN** 已登录账户为 `start-plan` 且页面请求额度快照
- **THEN** 宿主调用 `/api/v1/zcode-plan/billing/balance` 并将返回的 `plans` 与 `balances` 映射为可读的额度卡片与重置/到期时间

#### Scenario: Start Plan 接口暂不可用时保留上次有效快照
- **WHEN** `start-plan` 余额接口请求超时或返回 5xx 且内存中已有上次成功快照
- **THEN** 返回带 `stale: true` 标记的上次快照而非报错清空界面

### Requirement: 个人 Coding Plan 支持加油包（Booster Pack）余额查询与展示
当已登录账户为 `individual-coding-plan` 时，插件 MUST 并行查询当前部署业务域的 `GET /api/biz/boosterPack/usage/remaining` 与 `GET /api/biz/boosterPack/products`（使用业务登录 `accessToken` 鉴权，BigModel 与 Z.ai 按部署路由），并将加油包余额、已用/剩余比例及可用状态呈现于设置页额度区与对话栏额度浮层中；账号未购买加油包或接口不可用时 MUST 优雅降级，不影响主额度卡片渲染。

#### Scenario: 已购买加油包的用户查看余额
- **WHEN** 个人 Coding Plan 账户拥有有效加油包
- **THEN** 额度区域展示加油包卡片，显示剩余额度/百分比与状态信息

#### Scenario: 未购买加油包或接口失败不阻塞主额度
- **WHEN** 账户无加油包，或加油包接口返回错误
- **THEN** 主额度卡片（5 小时、周、月工具调用）正常展示，加油包区域按空态隐藏或以非阻塞方式提示

### Requirement: Team Plan 与个人 Coding Plan 使用 Project Access Token（PAT）鉴权且双区对称支持手动刷新
插件解析 Coding Plan 推理凭据时 MUST 通过 `POST .../api_keys/{id}/access_tokens`（`clientType: 'zcode'`）换取短期 PAT 并于临近失效时单飞续签，并在 OAuth 后失败时将 `loginState` 转为 `failed`；Team Plan MUST 在 BigModel 与 Z.ai 对称创建/查找专用密钥（`keyType: 2`、`usageScene: 1`）并支持作用域回显与「刷新凭据」。

#### Scenario: 个人与团队套餐换取 PAT 与自动续签
- **WHEN** 账户为 `individual-coding-plan`（排除 `projectType: '2'`，Key 名称 `zcode-api-key`）或 `team-coding-plan`（Key 名称 `zcode-team-api-key`、`keyType: 2`），且创建体携带 `usageScene: 1`
- **THEN** 插件携带 `Bearer` 登录业务 token 请求 `POST .../api_keys/{id}/access_tokens` 获取短期 PAT（`enable: false` 时显式拒绝），以请求起始时间加 `expiresIn * 1000` 计算失效时间并在临近过期时单飞续签

#### Scenario: Z.ai 团队套餐解析团队专用凭据
- **WHEN** 用户选择 `zai` 部署与 `team-coding-plan` 完成登录
- **THEN** 密钥解析查找或创建 `name: 'zcode-team-api-key'`、`keyType: 2`、`usageScene: 1` 的 API Key ID，经 `POST .../access_tokens` 换取 Project Access Token，并记录 `organizationId` / `projectId` 作用域与有效期

#### Scenario: OAuth 授权后换证或保存失败时安全退出等待态
- **WHEN** 浏览器完成 OAuth 授权但 `resolvePlanKey` 或凭据写入抛出异常
- **THEN** `runLogin` 与 `beginLogin` 将 `loginState` 转为 `failed`（保留失败原因）并停止轮询，禁止停留在 `waiting`

#### Scenario: 团队用户在账户页刷新凭据
- **WHEN** 已登录 `team-coding-plan` 用户点击账户卡片中的「刷新凭据」
- **THEN** 插件调用 `refreshCredential`，重新换取并写入 PAT，成功后给出明确反馈，失败时展示具体错误原因

### Requirement: 对齐 Monitor 鉴权头并呈现完整用量与官方 MCP 额度
- 插件调用 `/api/monitor/usage/quota/limit` 及 `/api/monitor/*` 系列接口时，MUST 遵循 ZCode 契约使用原始凭据 `authorization: <planKey>`（不附加错误前缀），避免因网关收紧鉴权头校验导致请求被拒；
- 用量趋势面板 MUST 展示已从 `credit-usage/usage-detail` 拉取的 `offPeakRate`（闲时占比）与 `totalCredits`（累计消耗积分，存在时显示）；
- 插件 MUST 支持以独立可选数据面查询 ZCode 官方 MCP 额度（`GET {zcodeApiOrigin}/api/v1/mcp/usage`，携带 5 头鉴权契约 `Authorization`、`X-Bigmodel-Authorization`、`Bigmodel-Target-Type`、`Bigmodel-Organization`、`Bigmodel-Project`），失败时静默降级不阻塞主额度。

#### Scenario: 展示闲时占比与积分指标
- **WHEN** Monitor 返回的 `credits` 包含 `cacheHitRate`、`offPeakRate` 与 `totalCredits`
- **THEN** 用量趋势页的活跃度/健康度网格同时渲染缓存命中率、闲时占比与消耗积分

#### Scenario: 官方 MCP 额度接口失败不影响主面板
- **WHEN** `/api/v1/mcp/usage` 返回 4xx/5xx 或网络超时
- **THEN** 主额度卡片（5 小时、周、工具调用）与用量趋势正常显示，不报错中断

### Requirement: JWT 与业务 Access Token 过期检测及 401 撤销恢复闭环
插件 MUST 建立完整的凭据失效检测与恢复语义：
- 启动恢复与读取账户状态时，MUST 同时检查 `zcodeJwt` 与 `accessToken` 的 JWT `exp`（对不含合法 `exp` 的历史/不透明 token 保持兼容）；任一确认过期时，状态 MUST 返回 `reauthentication-required`（或结构化过期标记），并原子清理派生 plan key 凭据与已点亮的模型路由；
- 业务接口（`/api/biz/*`、重置接口等）返回明确 HTTP 401 或业务码 `code === 401` 时，或返回空正文 200 / 普通 403 且经同凭据只读 `customerInfo` 核验确认为失效（401 或 BigModel 零字节 200 注销语义）时，MUST 在核对请求凭据仍匹配当前活跃账号后原子清理失效凭据与路由；网络错误、超时、5xx 或新登录覆盖后的旧请求 MUST NOT 误触发登出；
- 前端在检测到登录失效时 MUST 展示明确的「登录已过期，请重新登录」提示及一键「重新登录」入口，点击后直接按原部署与套餐类型发起重新授权。

#### Scenario: 启动时检测到已过期 JWT 自动清理并提示重登
- **WHEN** 本地存储的 `zcodeJwt` 或 `accessToken` 的 `exp` 已早于当前时间
- **THEN** 插件清理派生 plan key 与已点亮的模型路由，状态报告需重新认证，界面展示过期提示与一键重新登录按钮

#### Scenario: 业务接口 401 经核验后失效恢复
- **WHEN** 使用当前活跃账号 `accessToken` 调用业务接口返回明确 401（且期间未发生重新登录）
- **THEN** 插件原子清理已失效凭据与模型路由并通知界面进入需重新登录态

#### Scenario: 网络超时或 5xx 不触发误登出
- **WHEN** 业务接口或 Monitor 返回 HTTP 502 或请求超时
- **THEN** 插件保留当前登录状态与模型路由，仅在对应卡片展示网络/陈旧数据提示
