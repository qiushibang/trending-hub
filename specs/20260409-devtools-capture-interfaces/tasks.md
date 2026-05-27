# Tasks: DevTools 抓包与接口沉淀平台

**Input**: Design documents from `/specs/20260409-devtools-capture-interfaces/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: 本特性已在 spec/plan 中明确采用 TDD（Vitest + Playwright + Contract），因此包含测试任务并要求先测后实装。

**Organization**: 任务按用户故事分组，确保每个故事可独立实现与验证。

## Format: `[ID] [P?] [Story] Description`
- **[P]**: 可并行（不同文件、无依赖）
- **[Story]**: 任务归属用户故事（US1/US2/US3）
- 每条任务包含明确文件路径

## Path Conventions
- **Single project**: `src/`, `tests/` at repository root

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: 初始化项目骨架与开发基础设施

- [x] T001 初始化 TypeScript Node 项目骨架与目录结构（`src/`, `tests/`）
- [x] T002 [P] 配置 `tsconfig.json`、`eslint`、`prettier`、`vitest.config.ts`
- [x] T003 [P] 安装并配置核心依赖（CDP 客户端、Playwright、Zod、Pino、better-sqlite3）
- [x] T004 创建统一配置加载模块（`src/core/config/loadConfig.ts`）
- [x] T005 创建 CLI 入口与命令路由（`src/cli/index.ts`）

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 所有用户故事开始前必须完成的基础能力

**⚠️ CRITICAL**: 本阶段未完成，不得进入任何用户故事实现

- [x] T006 建立 SQLite schema 与迁移脚本（`src/storage/migrations/*.sql`）
- [x] T007 [P] 实现核心数据模型定义与 repository（`src/models/*.ts`, `src/storage/repositories/*.ts`）
- [x] T008 [P] 实现敏感信息脱敏与日志基建（`src/observability/logger.ts`, `src/observability/redaction.ts`）
- [x] T009 实现授权站点白名单与域名校验中间层（`src/core/security/authorizationGuard.ts`）
- [x] T010 实现会话加密存储基建（`src/core/session/credentialVault.ts`）
- [x] T011 实现统一错误模型与 API 响应封装（`src/core/errors/*`, `src/core/http/responseEnvelope.ts`）

**Checkpoint**: Foundation ready - US1/US2/US3 可进入实现

---

## Phase 3: User Story 1 - 浏览器控制抓包并自动沉淀候选接口 (Priority: P1) 🎯 MVP

**Goal**: 自动进入站点抓包，过滤 PATH 并输出候选接口清单

**Independent Test**: 在已登录站点执行采集，输出至少 10 条高价值候选接口

### Tests for User Story 1 ⚠️

**NOTE: 先写并执行失败测试，再进行实现**

- [x] T012 [P] [US1] 编写 CDP 连接与网络监听单元测试（`tests/unit/browser/cdpClient.test.ts`）
- [x] T013 [P] [US1] 编写 PATH 规则过滤与语义评分测试（`tests/unit/filter/pathFilter.test.ts`）
- [x] T014 [P] [US1] 编写采集流程集成测试（`tests/integration/capture/runCaptureFlow.test.ts`）
- [x] T015 [P] [US1] 编写候选接口清洗与模板化测试（`tests/unit/filter/candidateNormalizer.test.ts`）

### Implementation for User Story 1

- [x] T016 [P] [US1] 实现 CDP 连接器与事件订阅（`src/core/browser/cdpClient.ts`）
- [x] T017 [P] [US1] 实现抓包采集器（`src/core/capture/networkCaptureService.ts`）
- [x] T018 [P] [US1] 实现 PATH 规则过滤器（`src/core/filter/pathRuleFilter.ts`）
- [x] T019 [US1] 实现 Agent 语义评分与筛选编排（`src/core/filter/semanticFilterOrchestrator.ts`）
- [x] T020 [US1] 实现候选接口清洗器（去重/模板化/schemaHint）（`src/core/filter/candidateSanitizer.ts`）
- [x] T021 [US1] 实现采集任务 CLI 命令（`src/cli/commands/capture.ts`）
- [x] T022 [US1] 实现候选接口查询接口 `GET /api/candidates`（`src/core/http/routes/candidates.ts`）

**Checkpoint**: US1 可独立完成抓包→过滤→清洗→清单输出

---

## Phase 4: User Story 2 - 处理复杂登录态并复用合法会话 (Priority: P1)

**Goal**: 调用前校验会话，失效后完成用户授权刷新并恢复请求

**Independent Test**: 会话过期时可在授权流程后 2 分钟内恢复可调用

### Tests for User Story 2 ⚠️

- [x] T023 [P] [US2] 编写会话有效性探测状态机测试（`tests/unit/session/sessionProbeStateMachine.test.ts`）
- [x] T024 [P] [US2] 编写会话刷新集成测试（`tests/integration/session/refreshFlow.test.ts`）
- [x] T025 [P] [US2] 编写域名绑定与跨域阻断测试（`tests/unit/session/domainBindingGuard.test.ts`）
- [x] T026 [P] [US2] 编写 `POST /api/sessions/validate` / `refresh` 契约测试（`tests/contract/session.contract.test.ts`）

### Implementation for User Story 2

- [x] T027 [P] [US2] 实现会话有效性探测器（`src/core/session/sessionProbe.ts`）
- [x] T028 [US2] 实现用户授权会话刷新流程（`src/core/session/sessionRefreshCoordinator.ts`）
- [x] T029 [P] [US2] 实现域名绑定会话注入器（`src/core/session/domainBoundCookieInjector.ts`）
- [x] T030 [US2] 实现会话验证接口 `POST /api/sessions/validate`（`src/core/http/routes/sessionsValidate.ts`）
- [x] T031 [US2] 实现会话刷新接口 `POST /api/sessions/refresh`（`src/core/http/routes/sessionsRefresh.ts`）
- [x] T032 [US2] 将会话逻辑接入重放调用链（`src/core/replay/replayExecutor.ts`）

**Checkpoint**: US2 可独立完成会话探测、刷新与安全注入

---

## Phase 5: User Story 3 - 输出高质量“有用接口”清单供后续站点接入 (Priority: P2)

**Goal**: 产出可机器消费与人工阅读的接口资产清单，并提供可用性评分

**Independent Test**: 同站点连续 3 次采集，核心接口一致率满足阈值且可重放率达标

### Tests for User Story 3 ⚠️

- [x] T033 [P] [US3] 编写接口评分算法单元测试（`tests/unit/replay/candidateScoring.test.ts`）
- [x] T034 [P] [US3] 编写清单导出格式测试（JSON + report）（`tests/unit/output/catalogExporter.test.ts`）
- [x] T035 [P] [US3] 编写 `POST /api/candidates/{id}/replay` 契约测试（`tests/contract/candidatesReplay.contract.test.ts`）
- [x] T036 [P] [US3] 编写多站点插件回归测试（`tests/integration/plugins/multiSitePipeline.test.ts`）

### Implementation for User Story 3

- [x] T037 [P] [US3] 实现候选接口重放执行器（`src/core/replay/replayExecutor.ts`）
- [x] T038 [P] [US3] 实现候选接口评分器（`src/core/replay/candidateScorer.ts`）
- [x] T039 [US3] 实现清单导出器（`src/core/output/catalogExporter.ts`）
- [x] T040 [P] [US3] 实现站点插件接口与 GitHub/Twitter/ByteTech 插件骨架（`src/plugins/*`）
- [x] T041 [US3] 实现重放接口 `POST /api/candidates/{candidateId}/replay`（`src/core/http/routes/candidatesReplay.ts`）
- [x] T042 [US3] 实现 run 状态查询接口 `GET /api/capture/runs/{runId}`（`src/core/http/routes/captureRuns.ts`）

**Checkpoint**: US3 可独立输出高质量接口清单并完成重放验证

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: 跨用户故事的质量收敛与发布前校验

- [x] T043 [P] 统一补充结构化日志字段与 traceId（`src/observability/*`）
- [x] T044 [P] 追加敏感信息脱敏规则与扫描用例（`src/observability/redaction.ts`, `tests/unit/observability/redaction.test.ts`）
- [x] T045 校准性能阈值告警（采集时长/重放成功率）（`src/core/metrics/thresholdEvaluator.ts`）
- [x] T046 执行 quickstart 全链路验证并修正文档（`specs/20260409-devtools-capture-interfaces/quickstart.md`）
- [x] T047 对齐 OpenAPI 与实现响应结构（`contracts/openapi.yaml`, `src/core/http/routes/*`）

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: 可立即开始
- **Phase 2 (Foundational)**: 依赖 Phase 1，阻塞所有用户故事
- **Phase 3 (US1)**: 依赖 Phase 2
- **Phase 4 (US2)**: 依赖 Phase 2（可与 US1 并行，但建议先完成 US1 主链路）
- **Phase 5 (US3)**: 依赖 Phase 2 + 复用 US1/US2 产物
- **Phase 6 (Polish)**: 依赖目标用户故事完成

### User Story Dependencies

- **US1 (P1)**: MVP 主链路，建议最先完成
- **US2 (P1)**: 可独立验证，会话能力反哺 US1/US3
- **US3 (P2)**: 依赖采集与会话能力，但可独立验收输出质量

### Within Each User Story

- 先测试（RED）再实现（GREEN）再重构（REFACTOR）
- 模型/状态机先于服务编排
- 服务编排先于路由/API 暴露
- 完成故事级独立验收后再推进下一阶段

### Parallel Opportunities

- Phase 1: T002/T003 可并行
- Phase 2: T007/T008 可并行
- US1: T012~T015 并行；T016/T017/T018 并行
- US2: T023~T026 并行；T027/T029 并行
- US3: T033~T036 并行；T037/T038/T040 并行

---

## Parallel Example: User Story 1

```bash
Task: "[US1] tests/unit/browser/cdpClient.test.ts"
Task: "[US1] tests/unit/filter/pathFilter.test.ts"
Task: "[US1] tests/integration/capture/runCaptureFlow.test.ts"
Task: "[US1] src/core/browser/cdpClient.ts"
Task: "[US1] src/core/capture/networkCaptureService.ts"
Task: "[US1] src/core/filter/pathRuleFilter.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. 完成 Phase 1 + Phase 2
2. 完成 Phase 3（US1）
3. 执行 US1 独立验收（Top 候选接口产出）
4. 通过后进入 US2

### Incremental Delivery

1. US1：交付抓包与清洗主链路
2. US2：交付会话探测与刷新闭环
3. US3：交付重放评分与资产清单
4. Phase 6：统一收敛安全、可观测、契约一致性

### Parallel Team Strategy

- 开发 A：US1 抓包与过滤
- 开发 B：US2 会话与安全边界
- 开发 C：US3 重放评分与导出
- 共同：Phase 6 收敛

---

## Notes

- 总任务数：47
- [P] 任务可并行，前提是不同文件且无依赖冲突
- 每个用户故事均定义独立验收标准
- 任何越过授权边界的实现均不允许进入开发阶段
