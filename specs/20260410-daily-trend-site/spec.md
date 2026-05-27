# Feature Specification: 每日热点项目聚合网站

**Feature**: `20260410-daily-trend-site`
**Created**: 2026-04-10
**Status**: Draft
**Input**: User description: "我的需求核心是搭建一个网站，这个网站能够汇总 Twitter、ByteTech 和 GitHub 每天的热点项目前十名，并在网站上展示标题、介绍和原始链接。这个是一个新的 feature。实现上可以复用抓包原理，其中 Twitter 和 ByteTech 需要保留登录状态，可通过 Chrome DevTools MCP 解决登录态与文章抓取问题。该网站需要支持定时自动更新和手动刷新；排名按各平台各自官方/约定热度口径；页面按三个分区分别展示三类来源各自 Top 10；当 Twitter 或 ByteTech 登录态失效或抓取失败时，显示更新失败并保留上一次成功数据。"

## Clarifications

### Session 2026-04-14

- Q: Twitter 和 ByteTech 的信息获取要采用什么实现方式？ → A: 与 `/Users/bytedance/.openclaw/skills/bytetech` 一样，统一采用 Chrome DevTools MCP (model context protocol, 模型上下文协议) 直连本地已登录 Chrome，优先通过页面上下文 API (application programming interface, 应用程序接口) 调用或网络请求响应提取数据，DOM (document object model, 文档对象模型) 解析仅作回退。

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 查看三源当日热点榜单 (Priority: P1)

作为访问网站的用户，我希望在一个页面中分别看到 Twitter、ByteTech 和 GitHub 的当日热点项目 Top 10，以便快速了解当天值得关注的内容，并直接跳转原始链接。

**Why this priority**: 这是产品的核心交付结果。即使暂不支持复杂运维能力，只要能稳定展示三类榜单，网站就具备主要价值。

**Technical Implementation**:

- 搭建一个网站作为最终交付形态，而不是直接暴露抓包工具。
- 首页按三个分区展示三个来源：Twitter、ByteTech、GitHub。
- 每个分区展示各自“官方/约定”热度口径下的当日 Top 10，而不是跨平台混排。
- 每条项目至少展示标题、介绍和原始链接。
- GitHub 可直接基于公开趋势数据源或趋势页面抽取；Twitter 和 ByteTech 必须复用 `/Users/bytedance/.openclaw/skills/bytetech` 一致的采集模式：通过 Chrome DevTools MCP (model context protocol, 模型上下文协议) 直连本地已登录 Chrome，并优先使用页面上下文 API (application programming interface, 应用程序接口) 调用或网络响应提取热点数据。
- 页面需要展示数据更新时间与来源标识，便于用户区分榜单数据的时效性 [INFERRED]。

**Independent Test**: 启动网站后，访问首页即可看到三个来源分区，每个分区显示最多 10 条带标题、介绍、原始链接的项目。

**Acceptance Scenarios**:

1. **Given** 当天三类来源均有可用数据，**When** 用户打开首页，**Then** 页面分别展示 Twitter、ByteTech、GitHub 各自的 Top 10。
2. **Given** 用户查看任意榜单条目，**When** 用户点击原始链接，**Then** 系统跳转到对应来源的原始页面。

---

### User Story 2 - 定时自动更新并支持手动刷新 (Priority: P1)

作为网站维护者，我希望系统每天自动更新热点数据，并在需要时支持手动触发刷新，以保证页面内容与当天热点保持同步。

**Why this priority**: 网站若不能持续更新，就无法满足“每天热点”的目标；手动刷新则是处理数据滞后和运维回补的必要能力。

**Technical Implementation**:

- 系统需要支持定时自动更新，每天执行一次完整抓取与汇总流程。
- 系统需要支持手动刷新，由维护者主动触发更新任务。
- 更新流程要按来源分别执行，并将新结果持久化为当天榜单快照 [INFERRED]。
- 排名规则不做统一归一化，而是沿用各平台各自官方或约定的热度口径。
- 若同一天多次刷新，应以最新成功结果覆盖当天展示内容，同时保留必要的更新时间信息 [INFERRED]。

**Independent Test**: 配置一次自动更新并执行一次手动刷新后，页面显示的更新时间发生变化，且榜单内容可被重新加载。

**Acceptance Scenarios**:

1. **Given** 到达预设更新时间，**When** 定时任务触发，**Then** 系统自动抓取并更新三类来源的当天榜单。
2. **Given** 维护者需要立即更新数据，**When** 手动触发刷新，**Then** 系统重新抓取并更新网站展示内容。

---

### User Story 3 - 登录态失效时优雅降级 (Priority: P2)

作为网站用户，我希望当 Twitter 或 ByteTech 因登录态失效或抓取失败时，页面仍然可用，并保留上一次成功数据，同时清楚标识该来源更新失败。

**Why this priority**: Twitter 和 ByteTech 依赖登录态，失败是高概率场景；若没有降级策略，页面稳定性和用户信任度会明显下降。

**Technical Implementation**:

- Twitter 和 ByteTech 的抓取需要保留登录状态，并且实现方式必须与 `/Users/bytedance/.openclaw/skills/bytetech` 保持一致。
- 采集链路必须通过 Chrome DevTools MCP (model context protocol, 模型上下文协议) 连接已登录的本地 Chrome，复用已有 Cookie (cookie, 浏览器会话标识) 与页面上下文，而不是使用独立浏览器会话重新登录。
- 数据提取优先采用页面上下文内的 API (application programming interface, 应用程序接口) 调用、抓包得到的网络响应或站内接口返回；仅当站内接口无法稳定获取时，才允许退回到 DOM (document object model, 文档对象模型) / meta (metadata, 元数据) 解析。
- 当 Twitter 或 ByteTech 登录态失效、抓取失败或文章无法提取时，对应来源显示“更新失败”。
- 失败后必须保留该来源上一次成功数据，而不是清空区域。
- GitHub 作为无需登录态的来源，仍应继续正常展示 [INFERRED]。

**Independent Test**: 模拟 Twitter 或 ByteTech 抓取失败后重新打开首页，仍能看到上次成功数据，并看到明确的失败状态提示。

**Acceptance Scenarios**:

1. **Given** Twitter 抓取失败但存在上一次成功数据，**When** 用户打开首页，**Then** Twitter 分区显示上一次成功榜单并标记更新失败。
2. **Given** ByteTech 登录态失效，**When** 自动更新执行，**Then** ByteTech 分区保留旧数据且不会影响 GitHub 分区展示。

### Edge Cases

- 某一来源当天不足 10 条有效项目时，页面展示实际可用条数并保持分区存在。
- Twitter 或 ByteTech 登录态失效且从未成功抓取过时，页面显示“暂无数据”和失败状态。
- Chrome DevTools MCP (model context protocol, 模型上下文协议) 不可连接时，依赖登录态的来源更新失败，但网站其余来源仍可展示。
- 若检测到会话已跳转到统一登录页或缺少预期站内接口响应，应判定为登录态失效，而不是继续使用空页面结果覆盖旧数据。
- 同一项目在同一来源多次出现时，应去重后再参与该来源 Top 10 展示 [INFERRED]。
- 原始链接失效或被删除时，页面仍展示标题与介绍，并对链接不可用做提示 [INFERRED]。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 系统 MUST 提供一个网站首页，用于展示每日热点项目。
- **FR-002**: 系统 MUST 分别展示 Twitter、ByteTech 和 GitHub 三个来源的当日热点 Top 10。
- **FR-003**: 系统 MUST 为每条热点项目展示标题、介绍和原始链接。
- **FR-004**: 系统 MUST 按各平台各自官方或约定的热度口径计算和获取榜单结果。
- **FR-005**: 系统 MUST 支持每天至少一次定时自动更新。
- **FR-006**: 系统 MUST 支持手动刷新榜单数据。
- **FR-007**: 系统 MUST 对 Twitter 和 ByteTech 采用与 `/Users/bytedance/.openclaw/skills/bytetech` 一致的采集模式，并通过 Chrome DevTools MCP (model context protocol, 模型上下文协议) 处理登录态与页面访问。
- **FR-008**: 系统 MUST 在 Twitter 或 ByteTech 登录态失效或抓取失败时显示更新失败状态。
- **FR-009**: 系统 MUST 在来源更新失败时保留该来源上一次成功数据。
- **FR-010**: 系统 MUST 将不同来源的更新状态相互隔离，单个来源失败不得阻断其他来源展示。
- **FR-011**: 系统 MUST 优先通过页面上下文 API (application programming interface, 应用程序接口) 调用、网络请求响应或站内接口返回提取 Twitter 和 ByteTech 数据，DOM (document object model, 文档对象模型) / meta (metadata, 元数据) 解析仅可作为回退方案。

### Key Entities *(include if feature involves data)*

- **TrendSource**: 热点来源定义，包含来源名称、抓取方式、是否需要登录态、所绑定的浏览器 session (session, 会话) 名称与更新时间规则。
- **TrendingProject**: 热点项目记录，包含来源、标题、介绍、原始链接、排名、抓取日期。
- **DailyTrendSnapshot**: 某来源某一天的榜单快照，包含 Top 10 列表、更新时间、更新状态、失败原因、是否为回退数据，以及本次使用的提取路径（页面 API (application programming interface, 应用程序接口)、网络响应或 DOM (document object model, 文档对象模型) 回退）。
- **RefreshJob**: 一次定时或手动刷新任务，包含触发方式、开始结束时间、各来源执行结果。
- **SourceSession**: Twitter 或 ByteTech 的登录态上下文，包含来源标识、浏览器会话状态、最近校验时间，以及登录失效判定方式。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 用户打开首页后，能在 3 秒内看到至少一个来源的热点列表 [INFERRED]。
- **SC-002**: 在正常抓取条件下，三个来源中每个来源每日可成功产出最多 10 条热点项目。
- **SC-003**: 定时任务执行后，首页展示数据更新时间与最新成功刷新结果一致。
- **SC-004**: 在 Twitter 或 ByteTech 更新失败时，用户仍能看到该来源上一次成功数据，并明确识别失败状态。
- **SC-005**: 手动刷新触发后，维护者可在 10 分钟内看到新的刷新结果出现在网站页面上 [INFERRED]。

## Assumptions

- GitHub 热点数据可通过公开趋势页或公开可访问的数据源获取。
- Twitter 和 ByteTech 的抓取运行环境具备已登录的本地 Chrome，并可通过 Chrome DevTools MCP (model context protocol, 模型上下文协议) 复用同一浏览器上下文。
- 该网站优先面向内部使用或受控环境部署，允许依赖本地浏览器登录态完成受保护内容抓取 [INFERRED]。
