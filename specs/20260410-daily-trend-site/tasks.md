# Tasks: 每日热点项目聚合网站

**Input**: Design documents from `/specs/20260410-daily-trend-site/`  
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/  

**Tests**: 遵循宪章“测试先行与质量门禁”，在关键路径（抓取解析、失败回退、API 契约）安排必要测试。  

**Organization**: 任务按用户故事分组，确保每个故事可独立实现与验证。  

## Format: `[ID] [P?] [Story] Description`
- **[P]**: 可并行（不同文件、无依赖）
- **[Story]**: 任务归属用户故事（US1/US2/US3）
- 每条任务包含明确文件路径（以本 feature 规划目录为准）

## Path Conventions
- **Web app**:
  - `backend/src/collectors/`：来源抓取器（github/twitter/bytetech）
  - `backend/src/schedulers/`：调度与手动触发
  - `backend/src/services/`：快照与聚合服务
  - `backend/src/api/`：HTTP 路由
  - `backend/src/observability/`：日志与脱敏
  - `frontend/src/`：页面与前端服务
  - `specs/20260410-daily-trend-site/contracts/openapi.yaml`：契约

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: 初始化项目结构与基础设施

- [x] T001 建立 Web 项目结构骨架（`backend/`、`frontend/` 目录占位与 README）
- [x] T002 [P] 后端基础配置与日志脱敏（`backend/src/observability/*`）
- [x] T003 [P] 定义统一响应信封与错误模型（`backend/src/api/responseEnvelope.ts`、`error.ts`）
- [x] T004 配置 `tsconfig.json` / `vitest` / 运行脚本（`package.json`）

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 用户故事开始前的基础能力（存储/调度/模型）

- [x] T005 建立 SQLite schema 与迁移脚本（`backend/src/db/migrations/*.sql`）
- [x] T006 [P] 实现数据模型与仓储（`backend/src/models/*.ts`, `backend/src/repositories/*.ts`）
- [x] T007 [P] 实现快照服务与回退策略（`backend/src/services/snapshotService.ts`）
- [x] T008 [P] 实现调度器接口与 CRON (cron,计划任务) runner 占位（`backend/src/schedulers/cronRunner.ts`）
- [x] T009 加载与校验运行配置（`backend/src/config/loadConfig.ts`）

**Checkpoint**: Foundation ready - US1/US2/US3 可进入实现

---

## Phase 3: User Story 1 - 展示三来源当日 Top 10（P1）

**Goal**: 首页三分区分别展示 GitHub/Twitter/ByteTech 当日 Top10（先从 GitHub 打通）

**Independent Test**: 启动网站后，首页能展示 GitHub 当日 Top10，含标题/介绍/原始链接与更新时间；Twitter/ByteTech 可先显示“暂无数据”占位。

### Implementation for User Story 1

- [x] T010 [P] [US1] GitHub 抓取器（Trending 页面/接口解析）（`backend/src/collectors/githubCollector.ts`）
- [x] T011 [P] [US1] GitHub 抓取解析单元测试（`backend/tests/unit/collectors/githubCollector.test.ts`）
- [x] T012 [US1] 聚合服务接入 GitHub 快照写入（`backend/src/services/aggregateService.ts`）
- [x] T013 [US1] 实现 `GET /api/trends/github/daily`（`backend/src/api/trendsGithub.ts`）
- [x] T014 [US1] 契约测试：`/api/trends/{source}/daily`（`backend/tests/contract/trendsGithub.contract.test.ts`）
- [x] T015 [US1] 前端首页三分区页面与 GitHub 分区渲染（`frontend/src/pages/Home.tsx`）

**Checkpoint**: US1 可独立完成 GitHub → 快照 → API → 页面渲染闭环

---

## Phase 4: User Story 2 - 定时自动更新 + 手动刷新（P1）

**Goal**: 每日自动更新，并支持维护者手动触发刷新

**Independent Test**: 配置定时任务后每日落地新快照；手动刷新可立即触发 GitHub 抓取更新并落地。

### Implementation for User Story 2

- [x] T016 [P] [US2] CRON 调度：每日自动抓取 GitHub（`backend/src/schedulers/cronRunner.ts`）
- [x] T017 [US2] 手动刷新接口 `POST /api/refresh`（`backend/src/api/refresh.ts`）
- [x] T018 [US2] 接入快照服务：按来源写入当日快照（`backend/src/services/snapshotService.ts`）
- [x] T019 [US2] 状态接口 `GET /api/status`（`backend/src/api/status.ts`）
- [x] T020 [US2] 前端手动刷新按钮与状态显示（`frontend/src/services/api.ts`, `frontend/src/pages/Home.tsx`）

**Checkpoint**: US2 可独立完成调度/手动触发与状态查询

---

## Phase 5: User Story 3 - 登录态失效时优雅降级（P2）

**Goal**: 接入 Twitter/ByteTech；登录态失效或抓取失败时回退到上次成功数据并标记失败

**Independent Test**: 模拟 Twitter 或 ByteTech 抓取失败，页面仍展示上次成功数据并显示失败标记。

### Implementation for User Story 3

- [x] T021 [P] [US3] MCP (model context protocol,模型上下文协议)/CDP 驱动浏览器采集能力接入（`backend/src/collectors/browserClient.ts`）
- [x] T022 [P] [US3] Twitter 抓取器（Top Tweets 含项目链接抽取）（`backend/src/collectors/twitterCollector.ts`）
- [x] T023 [P] [US3] ByteTech 抓取器（站内热门页面抽取）（`backend/src/collectors/bytetechCollector.ts`）
- [x] T024 [US3] 失败回退与状态标记逻辑（`backend/src/services/snapshotService.ts`）
- [x] T025 [US3] 契约测试：失败时返回 `status=fallback/failed` 与上次成功数据（`backend/tests/contract/trendsFallback.contract.test.ts`）
- [x] T026 [US3] 前端失败 UI 与回退数据渲染（`frontend/src/pages/Home.tsx`）
- [x] T031 [US3] 以 `/Users/bytedance/.openclaw/skills/bytetech` 为基准，重构受保护来源浏览器适配层为 Chrome DevTools MCP (model context protocol,模型上下文协议) / `agent-browser` session (session,会话) 模式（`backend/src/collectors/browserClient.ts`）
- [x] T032 [US3] 以站内 API (application programming interface,应用程序接口) / 网络响应优先、DOM (document object model,文档对象模型) 回退的方式重做 ByteTech 热点采集（`backend/src/collectors/bytetechCollector.ts`）
- [x] T033 [US3] 按与 ByteTech 相同的 MCP / `agent-browser` 模式重做 Twitter 热点采集，并补充登录态失效判定（`backend/src/collectors/twitterCollector.ts`）
- [x] T034 [US3] 增加受保护来源集成测试，覆盖登录页跳转、缺少预期网络响应、DOM 回退三类场景（`backend/tests/integration/protectedCollectors.test.ts`）
- [x] T035 [US3] 更新运行说明与环境变量，明确 `mcporter` / `agent-browser` / 浏览器 session 启动步骤（`specs/20260410-daily-trend-site/quickstart.md`, `backend/README.md`）
- [x] T036 [US3] 修复 Chrome DevTools MCP (model context protocol,模型上下文协议) 页签选择与返回值解包，确保脚本执行与网络抓取始终命中当前热点页（`backend/src/collectors/browserClient.ts`）
- [x] T037 [US3] 基于 `ByteTech` 实际 `article/feed` 响应重写热点解析，直接使用 feed 数据生成 Top 10（`backend/src/collectors/bytetechCollector.ts`）
- [x] T038 [US3] 基于 `Twitter/X` 实际 `GenericTimelineById`/`ExplorePage` 响应重写热点解析，并在无稳定外链时回退为趋势词搜索链接（`backend/src/collectors/twitterCollector.ts`, `backend/tests/integration/protectedCollectors.test.ts`）

**Checkpoint**: 已完成首版登录态来源接入与失败降级闭环；澄清后的 skill 对齐增量由 T031-T035 继续收口

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: 跨故事的质量收敛与发布前校验

- [x] T027 [P] 脱敏与日志字段一致性检查（`backend/src/observability/*`）
- [x] T028 [P] 性能阈值与超时策略（抓取耗时/页面首屏）（`backend/src/schedulers/*`, `frontend/src/`）
- [x] T029 前端样式与可用性细化（loading/empty/error）
- [x] T030 更新 quickstart 与 README（`specs/20260410-daily-trend-site/quickstart.md`）

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: 可立即开始  
- **Phase 2 (Foundational)**: 依赖 Phase 1，阻塞所有用户故事  
- **Phase 3 (US1)**: 依赖 Phase 2  
- **Phase 4 (US2)**: 依赖 Phase 2（可与 US1 并行，但建议先完成 US1 主链路）  
- **Phase 5 (US3)**: 依赖 Phase 2 + 复用 US1/US2 产物  
- **Phase 6 (Polish)**: 依赖目标用户故事完成  

### Within Each User Story

- 核心路径：抓取 → 快照 → API → 页面  
- 同文件内的任务顺序执行；不同文件可并行（标注 [P]）  

### Parallel Opportunities

- Phase 1: T002/T003 可并行  
- Phase 2: T006/T007/T008 可并行  
- US1: T010/T011 并行（实现与单测），T012~T015 串行  
- US2: T016/T018 并行；T017/T019/T020 串行  
- US3: T021/T022/T023 并行；T024~T026 串行  

---

## Implementation Strategy

### MVP First（US1 Only）
1. 完成 Phase 1 + Phase 2  
2. 完成 US1（GitHub → 快照 → API → 页面）  
3. 具备基本可用的首页  

### Incremental Delivery
1. US1：GitHub 分区闭环  
2. US2：调度与手动刷新闭环  
3. US3：Twitter/ByteTech 接入与失败降级  
4. Phase 6：统一收敛与发布校验  
