# Feature Specification: DevTools 抓包与接口沉淀平台

**Feature**: `20260409-devtools-capture-interfaces`
**Created**: 2026-04-09
**Status**: Draft
**Input**: User description: "思路
- 核心是浏览器控制，后文会说
- 连接 Chrome 的 DevTools , 自动进入这个网站 收集请求抓包 
- Agent 对有意义的 PATH 进行过滤封装
- 最终清洗出一些有用的接口 
- 最核心的是登录态( Cookie 和 Session） , 我想了很多办法 , 每一个网站的鉴权方式可能都不一样，而且很复杂 。我最后想了一个简单粗暴的办法。
  - 在请求某个接口的时候 先看一下本地的 Cookie 是否有效 如果已经失效了 就直接打开用户本地的 Chrome 去提取一下 Cookie ，然后带着现成的 Cookie 去请求任何网站 ，这个方法基本上通杀目前所有网站 ，而且借助 Agent 的推理能力 这个效率是极其快的。   这几个网站有一个问题比较难就是登陆状态，目前这个思路是可行的解决方案，chrome devtools mcp我已经安装了，并且谷歌浏览器打开了远程调试。"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 浏览器控制抓包并自动沉淀候选接口 (Priority: P1)

作为开发者，我希望系统能连接本机 Chrome DevTools，自动进入目标网站并抓取网络请求，
再通过 Agent 过滤有价值 PATH，形成可复用的候选接口列表。

**Why this priority**: 这是整套方案的主链路，决定是否能从“浏览行为”转化为“可用接口资产”。

**Technical Implementation**:

- 核心能力是浏览器控制：通过 Chrome DevTools 协议连接到本地已开启远程调试的 Chrome 实例。
- 自动化流程：进入站点 → 监听页面网络请求 → 记录请求元数据（method/path/status/content-type/source-page）。
- Agent 过滤封装：对抓到的 PATH 做语义筛选，剔除静态资源与无业务意义请求，保留高价值 API PATH。
- 接口清洗：对候选接口做去重、参数模板化、响应字段摘要，输出“可调用接口目录”。
- 输出结构包含：`site`、`path`、`method`、`authType`、`sampleHeaders`、`sampleQuery`、`responseSchemaHint`、`confidenceScore`。
- 运行前检查：验证 chrome devtools mcp 已可用，且 Chrome 远程调试端口可连接。

**Independent Test**: 在已登录目标站点的前提下执行一次采集任务，成功输出至少 10 条有效候选接口。

**Acceptance Scenarios**:

1. **Given** DevTools 可连接且目标站点可访问，**When** 执行自动抓包，**Then** 系统输出结构化候选接口列表。
2. **Given** 抓取到大量请求，**When** Agent 执行 PATH 过滤，**Then** 输出结果中静态资源请求占比低于 5% [INFERRED]。

---

### User Story 2 - 处理复杂登录态并复用合法会话 (Priority: P1)

作为开发者，我希望系统能在接口调用前检查本地登录态（Cookie/Session）是否有效，
若失效则引导从用户本地 Chrome 获取最新会话后再请求接口，以降低多站点鉴权接入成本。

**Why this priority**: 用户明确指出“最核心的是登录态”，且不同网站鉴权方式复杂，直接影响采集成功率。

**Technical Implementation**:

- 会话策略：请求前先做会话有效性探测（轻量探测接口或受保护资源探测）。
- 失效处理：若会话失效，触发“用户授权刷新会话”流程，从本地 Chrome 会话上下文读取目标站点会话信息。
- 会话注入：将刷新后的 Cookie/Session 仅用于对应站点域名请求，不跨站复用。
- 安全边界：仅允许用户已授权目标站点；禁止“任意网站通用绕过”模式，必须遵循站点条款与本地授权。
- 会话存储：本地加密存储，带过期时间与域名绑定；日志中脱敏敏感字段。
- 鉴权抽象：支持 Cookie、Session、Token 三类鉴权映射，统一到调用中间层 [INFERRED]。

**Independent Test**: 将本地会话设为过期后重跑任务，系统能完成会话刷新并恢复接口调用成功。

**Acceptance Scenarios**:

1. **Given** 本地会话有效，**When** 请求目标接口，**Then** 直接成功返回业务数据。
2. **Given** 本地会话失效，**When** 用户授权刷新会话，**Then** 系统更新会话并完成接口请求。

---

### User Story 3 - 输出高质量“有用接口”清单供后续站点接入 (Priority: P2)

作为开发者，我希望最终得到“有用接口”清单，包含调用说明和风险标注，
便于后续接入每日学习热榜网站的数据源。

**Why this priority**: 抓包只是手段，最终目标是沉淀可复用接口资产并提升后续接入效率。

**Technical Implementation**:

- 清洗规则：按业务语义对接口分类（列表、详情、搜索、用户态相关）。
- 质量打分：依据稳定性、鉴权复杂度、字段完整度、可重放成功率计算接口可用分。
- 结果产物：生成接口清单（JSON + 可读报告），包含调用示例与注意事项。
- 可观测性：记录每次采集的成功率、会话刷新次数、接口重放成功率。
- 兼容多站点：以站点插件形式扩展规则，避免硬编码单站逻辑 [INFERRED]。

**Independent Test**: 对同一站点连续执行 3 次采集，接口清单核心条目一致率达到目标阈值。

**Acceptance Scenarios**:

1. **Given** 采集任务完成，**When** 查看输出清单，**Then** 每条接口均含 PATH、方法、鉴权说明与字段摘要。
2. **Given** 多站点场景，**When** 运行统一流程，**Then** 输出按站点分组且可独立调用验证。

---

### Edge Cases

- Chrome 远程调试端口不可达时，任务应快速失败并给出修复指引。
- 站点强反爬/频控导致偶发 401/429 时，应退避重试并标注“受限接口”。
- 同一路径在不同登录态返回结构不同，应分角色保存 schema 提示。
- 会话刷新成功但调用仍失败时，应触发鉴权类型回退检查（Cookie/Session/Token）。
- PATH 含动态片段（如 `/api/post/123`）时，应归一化为模板路径（如 `/api/post/{id}`）。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 系统 MUST 基于浏览器控制连接本机 Chrome DevTools 并自动抓取网络请求。
- **FR-002**: 系统 MUST 对抓取请求进行 PATH 过滤与封装，输出业务相关候选接口。
- **FR-003**: 系统 MUST 对候选接口进行清洗（去重、模板化、字段摘要）并形成可复用清单。
- **FR-004**: 系统 MUST 在调用前校验本地会话（Cookie/Session）有效性。
- **FR-005**: 会话失效时系统 MUST 提供用户授权的会话刷新流程并恢复调用。
- **FR-006**: 系统 MUST 将会话与域名绑定，禁止跨域复用敏感会话信息。
- **FR-007**: 系统 MUST 仅支持用户已授权站点，遵守站点条款与访问边界。
- **FR-008**: 系统 MUST 对敏感信息做脱敏日志与本地加密存储。
- **FR-009**: 系统 MUST 输出接口调用元数据与可用性评分，支持后续系统消费。
- **FR-010**: 系统 MUST 提供可观测指标（采集成功率、重放成功率、会话刷新次数）。

### Key Entities *(include if feature involves data)*

- **SiteProfile**: 站点配置实体，包含域名、入口 URL、鉴权策略、采集规则。
- **CapturedRequest**: 抓包请求实体，包含 path、method、headers 摘要、response 样本、来源页面。
- **SessionCredential**: 会话凭据实体，包含域名绑定、过期时间、加密内容、最近验证时间。
- **ApiCandidate**: 候选接口实体，包含模板路径、参数提示、鉴权类型、可用分、风险标签。
- **CaptureRun**: 采集任务实体，包含开始/结束时间、任务状态、统计指标与错误摘要。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 在已授权站点上，单次自动采集任务可在 10 分钟内产出接口清单。
- **SC-002**: 候选接口中“可成功重放”的接口占比达到 80% 以上。
- **SC-003**: 会话过期场景下，用户授权刷新后 2 分钟内恢复可调用状态。
- **SC-004**: 每次任务输出至少包含 1 份机器可读 JSON 清单和 1 份人工可读报告。
- **SC-005**: 任务日志中敏感字段泄漏率为 0（按脱敏规则扫描）。

## Assumptions

- 当前环境已安装并可访问 chrome devtools mcp。
- Google Chrome 已开启远程调试，且用户具备本机浏览器会话访问授权。
- 目标是用于已授权站点的数据接入与开发测试，不用于绕过访问控制或未授权抓取。
