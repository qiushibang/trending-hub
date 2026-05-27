# Feature Specification: 每日学习热榜聚合网站

**Feature**: `20260409-daily-learning-trends`
**Created**: 2026-04-09
**Status**: Draft
**Input**: User description: "现在我需要一个每日学习的网站，这个网址能显示每天github、twitter、bytetech等网站中热度最高的前10名的文章，能够详细的展示，最好图文并貌。"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 查看每日跨平台 Top10 热门内容 (Priority: P1)

作为学习用户，我打开网站后可以看到“今天”来自 GitHub、Twitter、ByteTech 等来源的热门内容 Top10，
每条内容有标题、来源、热度指标、发布时间和摘要，便于我快速筛选当天最值得阅读的内容。

**Why this priority**: 这是产品核心价值，必须先满足“每日 + 多源 + Top10”主需求。

**Technical Implementation**:

- 数据采集层采用多源适配器（GitHub/Twitter/ByteTech）[INFERRED]。
- 统一聚合任务每日定时执行，生成当天榜单快照（按来源和全站两个维度）[INFERRED]。
- 热度计算采用来源原生指标映射（如 star/转发/点赞/阅读），再做标准化排序 [INFERRED]。
- 列表页接口返回前 10 条，字段包含：`id`、`title`、`source`、`sourceUrl`、`score`、`publishedAt`、`summary`、`coverImage`。
- 页面默认展示“今日总榜 Top10”，支持按来源切换查看 Top10 [INFERRED]。
- 若某来源当日不足 10 条，系统应以可用条目展示并标记“数据不足” [INFERRED]。

**Independent Test**: 在种子数据下访问首页，确认当天可展示 Top10 且包含 GitHub/Twitter/ByteTech 数据项。

**Acceptance Scenarios**:

1. **Given** 当天采集任务成功，**When** 用户打开首页，**Then** 页面展示当天热门 Top10 列表。
2. **Given** 用户切换来源为 GitHub，**When** 来源榜加载完成，**Then** 页面展示 GitHub 当日前 10 热门内容。

---

### User Story 2 - 查看图文并茂的文章详情 (Priority: P2)

作为学习用户，我点击某条热门内容后可以查看详细页面，页面应图文并茂展示核心信息，
包含封面图、正文摘要/摘录、来源信息、作者信息（若可用）以及跳转原文链接。

**Why this priority**: 用户明确要求“能够详细展示，最好图文并貌（图文并茂）”，影响体验质量。

**Technical Implementation**:

- 详情页通过 `contentId` 查询聚合后的详情快照，优先展示封面图与结构化摘要 [INFERRED]。
- 图文展示策略：
  - 有封面图则展示封面图；
  - 无封面图则使用来源默认占位图；
  - 正文展示为“可读摘要 + 关键段落”，保留“查看原文”跳转 [INFERRED]。
- 详情接口字段包含：`title`、`source`、`author`、`publishedAt`、`score`、`tags`、`coverImage`、`contentBlocks`、`sourceUrl`。
- `contentBlocks` 支持文本段、图片段两类渲染单元，前端按顺序渲染以实现图文混排 [INFERRED]。
- 外链打开新窗口并带来源标识，便于追溯 [INFERRED]。

**Independent Test**: 点击任一列表项进入详情，确认页面含图片与文本块，且可跳转原文。

**Acceptance Scenarios**:

1. **Given** 列表中存在带封面图内容，**When** 用户进入详情页，**Then** 可看到图文混排详情和原文链接。
2. **Given** 内容无封面图，**When** 用户进入详情页，**Then** 系统展示占位图且不影响正文阅读。

---

### User Story 3 - 保障每日可用与可读性体验 (Priority: P3)

作为学习用户，我希望网站每天都能稳定更新，并在加载失败时得到明确提示，不影响我继续浏览。

**Why this priority**: 每日学习场景对稳定性和连续性要求高，是长期留存基础。

**Technical Implementation**:

- 每日定时任务完成后写入“日期版本快照”，前端默认读取当天最新快照 [INFERRED]。
- 若当天快照不可用，回退到最近可用日期并提示“当前展示最近更新数据” [INFERRED]。
- 列表/详情接口返回统一响应结构：`success`、`data`、`error`、`metadata`（含日期、来源、总数）。
- 前端提供加载态、空态、错误态；错误态需给出可操作文案（重试/切换来源）。
- 记录关键可观测事件：采集任务结果、接口错误、详情加载失败 [INFERRED]。

**Independent Test**: 模拟当天无新数据与接口错误场景，确认回退策略与错误提示生效。

**Acceptance Scenarios**:

1. **Given** 当天数据采集失败，**When** 用户访问首页，**Then** 系统展示最近可用榜单并提示数据日期。

---

### Edge Cases

- 某来源当日数据不足 10 条时，展示可用条目并标识来源数据不足。
- 某内容缺少图片时，使用占位图并保持详情页布局稳定。
- 某来源接口限流/失败时，不阻塞其他来源展示，并提示该来源暂不可用。
- 出现重复内容（跨平台同链接）时，按规则去重并保留多来源标记 [INFERRED]。
- 排名分数并列时，按发布时间倒序打破并列 [INFERRED]。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 系统 MUST 提供一个“每日学习网站”，面向学习用户展示每日热门内容。
- **FR-002**: 系统 MUST 聚合 GitHub、Twitter、ByteTech 等来源的热门内容。
- **FR-003**: 系统 MUST 对“每日”内容进行排序并展示前 10 名（Top10）。
- **FR-004**: 用户 MUST 能在列表中查看每条内容的标题、来源、热度、发布时间与摘要。
- **FR-005**: 用户 MUST 能进入详情页查看图文并茂的详细内容并跳转原文。
- **FR-006**: 系统 MUST 在边界输入与外部数据接入时执行校验、清洗与去重。
- **FR-007**: 系统 MUST 使用安全的密钥管理方式访问第三方来源，不得硬编码凭据。
- **FR-008**: 系统 MUST 记录关键链路可观测信息（采集、聚合、接口、渲染错误）。
- **FR-009**: 系统 MUST 在数据不足或来源失败时提供可读提示与可用降级策略。
- **FR-010**: 系统 MUST 支持按来源查看对应 Top10 榜单 [INFERRED]。

### Key Entities *(include if feature involves data)*

- **SourcePlatform**: 内容来源平台（GitHub/Twitter/ByteTech），包含平台标识、采集状态、限流信息。
- **TrendingItem**: 热门条目，包含标题、摘要、来源链接、热度分值、发布时间、封面图、标签。
- **DailyRankingSnapshot**: 每日榜单快照，包含日期、榜单类型（总榜/来源榜）、Top10 条目集合。
- **ContentDetail**: 详情内容结构，包含图文块、作者信息、原文跳转信息与展示元数据。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 用户在 60 秒内可完成“打开网站并浏览当天 Top10”的核心任务。
- **SC-002**: 当日榜单页面中，至少 95% 的访问可在 3 秒内看到首屏可读内容。
- **SC-003**: 至少 90% 的榜单条目可进入详情页并看到图文展示（含占位图策略）。
- **SC-004**: 当单一来源异常时，其他来源榜单仍可用，用户可继续完成浏览任务。
- **SC-005**: 用户对“每日学习价值”主观反馈达到 4/5 分及以上（问卷或站内评分）[INFERRED]。
