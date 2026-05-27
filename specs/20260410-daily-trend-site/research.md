# Research: 20260410-daily-trend-site

## Decision 1: 以“热点网站”为最终产品，抓包能力作为采集手段

- **Decision**: 最终交付为 Web 网站；Chrome DevTools MCP / CDP 仅作为 `Twitter` 与 `ByteTech` 数据获取的底层手段。
- **Rationale**: 用户明确说明“真正需要的功能是热点网站 feature”，抓包平台不是最终产品。
- **Alternatives considered**:
  - 直接交付抓包工具：偏离最终用户价值。
  - 全平台都用公开接口：对 Twitter/ByteTech 登录态场景不可行。

## Decision 2: 三来源分区展示，不做跨平台总榜

- **Decision**: 页面按 `Twitter`、`ByteTech`、`GitHub` 三个分区各自展示 Top 10。
- **Rationale**: 用户已明确要求按三个分区展示；各平台热度口径不同，强行混排会造成解释成本和排序争议。
- **Alternatives considered**:
  - 统一混合总榜：难以保持口径一致。
  - Tab（tab,标签页）切换：不如同屏三分区直观。

## Decision 3: 各平台沿用官方/约定热度口径

- **Decision**: GitHub 使用 Trending（按当天趋势），Twitter 按含项目链接的高热内容聚合，ByteTech 按其站内热门口径抓取。
- **Rationale**: 用户要求沿用各平台官方/约定热度口径，而不是自行归一化计算。
- **Alternatives considered**:
  - 自建归一化热度分：实现复杂且与用户意图不一致。

## Decision 4: 调度模式采用“每日自动 + 手动刷新”

- **Decision**: 使用定时任务每日自动刷新，同时保留人工触发刷新入口。
- **Rationale**: 同时满足常规日更与人工补采、重试的需求。
- **Alternatives considered**:
  - 仅自动刷新：无法应对数据延迟与人工重试。
  - 仅手动刷新：运维负担高。

## Decision 5: 失败回退到“上一次成功数据”

- **Decision**: `Twitter` 或 `ByteTech` 登录态失效、抓取失败时，页面显示失败标记并回退到最近一次成功快照。
- **Rationale**: 用户明确要求“显示更新失败并保留上一次成功数据”。
- **Alternatives considered**:
  - 清空区域：用户体验差。
  - 整页失败：会放大单源故障影响。

## Decision 6: 存储采用 SQLite 快照模型

- **Decision**: 使用 SQLite 存储每日榜单快照、刷新任务与各来源状态；前端页面读取最新快照渲染。
- **Rationale**: 轻量、易落地、适合单机或小规模部署，也便于保留上次成功数据。
- **Alternatives considered**:
  - 纯内存：重启后无法保留快照，不满足失败回退。
  - 外部数据库：首期过重。

## Decision 7: 前后端分离，后端负责采集与 API

- **Decision**: 后端负责抓取、调度、聚合、状态管理；前端只负责展示与手动刷新。
- **Rationale**: 采集依赖浏览器控制与登录态，不适合放在前端；同时符合网站产品交付模式。
- **Alternatives considered**:
  - 仅静态页面：不利于实时状态展示与手动刷新。
  - 纯 CLI：不符合“搭建一个网站”的目标。

## Decision 8: 测试策略采用“单元 + 集成 + 契约”

- **Decision**: 单元测试覆盖解析/去重/排序/回退逻辑；集成测试覆盖调度与来源抓取流程；契约测试覆盖 API 响应。
- **Rationale**: 与宪章中的 TDD（test-driven development,测试驱动开发）要求一致，并能覆盖登录态与失败降级关键路径。
- **Alternatives considered**:
  - 仅 E2E（end-to-end,端到端）测试：排障成本高。
  - 仅单元测试：无法覆盖浏览器抓取与调度闭环。

## Decision 9: `Twitter` 与 `ByteTech` 采集方式必须对齐现有 `bytetech` skill

- **Decision**: `Twitter` 与 `ByteTech` 的受保护数据获取统一复用 `/Users/bytedance/.openclaw/skills/bytetech` 的实现模式：通过 Chrome DevTools MCP (model context protocol,模型上下文协议) / `mcporter` 复用用户本地已登录 Chrome，优先在页面上下文中发起 API (application programming interface,应用程序接口) 请求或读取网络响应，DOM (document object model,文档对象模型) / meta (metadata,元数据) 解析仅作回退。
- **Rationale**: 用户明确要求实现方式必须与现有 skill 一致；该模式比泛化的 HTML 抓取更稳定，也更符合复用优先原则。
- **Implementation notes**:
  - 需要有可用的 `chrome-devtools` MCP server 与登录态校验规则。
  - 需要检测是否跳转到统一登录页，避免把空页面误判为成功抓取。
  - 对 `ByteTech` 优先使用站内接口与网络请求响应；`Twitter` 采用同样的 MCP 直连模式与“接口优先、DOM 回退”的采集策略。
- **Alternatives considered**:
  - 保持当前 `Playwright` + `connectOverCDP` 为主路径：与用户指定 skill 不一致。
  - 纯 DOM 抓取：对受保护页面和频繁变更结构不够稳定。
