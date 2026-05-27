---
description: "Implementation plan template for feature development"
---

# Implementation Plan: 每日热点项目聚合网站

**Feature**: `20260410-daily-trend-site` | **Date**: 2026-04-10 | **Spec**: [/specs/20260410-daily-trend-site/spec.md](/Users/bytedance/Desktop/ttadk_test/claude_project/specs/20260410-daily-trend-site/spec.md)
**Input**: Feature specification from `/specs/20260410-daily-trend-site/spec.md`

**Note**: This template is filled in by the `/adk:sdd:plan` command. See `.ttadk/plugins/ttadk/core/commands/adk/sdd/plan.md` for the execution workflow.

## Summary

构建一个网站，按三个分区分别展示 `Twitter`、`ByteTech`、`GitHub` 当日 Top 10 热点项目（标题、介绍、原始链接）。支持“定时自动更新 + 手动刷新”。各来源排名采用各平台官方/约定口径，不做跨平台混排。对 `Twitter`/`ByteTech` 需要保留登录态，采集实现必须与 `/Users/bytedance/.openclaw/skills/bytetech` 保持一致：使用 Chrome DevTools MCP (model context protocol,模型上下文协议) 连接已登录本地 Chrome，优先通过页面上下文 API (application programming interface,应用程序接口) 调用或网络响应提取数据，DOM (document object model,文档对象模型) 解析仅作回退。更新失败时保留上一次成功数据并明确标识。

## Technical Context

**Language/Version**: TypeScript 5.x + Node.js 20 LTS  
**Primary Dependencies**: Chrome DevTools MCP / `mcporter`、Zod（schema 校验）、Pino（日志）  
**Storage**: SQLite（快照/任务元数据）+ 本地文件（可选，静态导出）  
**Testing**: Vitest（单元/契约）、Playwright（集成/抓取流程）  
**Target Platform**: macOS/Linux 开发机或轻量服务节点（需可连接本地/受控浏览器）  
**Project Type**: web（后端 API (application programming interface,应用程序接口) + 静态前端）  
**Performance Goals**: 首屏 3s 内展示任一来源；每日抓取 ≤ 10 分钟；失败自动降级  
**Constraints**: 登录态仅本地/受控环境；`Twitter`/`ByteTech` 必须复用已有浏览器 session (session, 会话)；不得跨源泄露会话；不得以独立 `Playwright` 浏览器作为主采集路径；脱敏日志  
**Scale/Scope**: 首期三来源 × 每日 Top10；后续可扩来源

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **Spec Traceability**: plan 已覆盖热点网站目标、三来源、更新方式、失败回退与 MCP 登录态方案。
- [x] **TDD Discipline**: 计划采用单元 + 集成 + 契约测试，满足测试先行与质量门禁要求。
- [x] **Reuse & Consistency**: 复用现有抓包/CDP 思路作为采集手段，同时以网站作为最终交付层。
- [x] **Security Boundaries**: 明确登录态仅用于受控环境，日志脱敏，来源失败相互隔离。
- [x] **Observability & Verification**: 定义抓取耗时、成功/失败、回退命中与更新时间验证路径。

## Project Structure

### Documentation (this feature)

```
specs/[FEATURE_NAME]/
├── plan.md              # This file (/adk.plan command output)
├── research.md          # Phase 0 output (/adk.plan command)
├── data-model.md        # Phase 1 output (/adk.plan command)
├── quickstart.md        # Phase 1 output (/adk.plan command)
├── contracts/           # Phase 1 output (/adk.plan command)
└── tasks.md             # Phase 2 output (/adk.tasks command - NOT created by /adk.plan)
```

### Source Code (repository root)

```
backend/
├── src/
│   ├── collectors/           # 各来源抓取器（github/twitter/bytetech）
│   ├── schedulers/           # 定时与手动触发（cron runner）
│   ├── services/             # 聚合服务、快照读写
│   ├── api/                  # HTTP (hypertext transfer protocol,超文本传输协议) 路由（/api/trends/*, /api/refresh, /api/status）
│   └── observability/        # 日志与脱敏
└── tests/
    ├── unit/
    ├── integration/
    └── contract/

frontend/
├── src/
│   ├── pages/                # 首页三分区展示
│   └── services/             # 调用 backend API
└── tests/
```

**Structure Decision**: 采用 Web 前后端结构；后端负责抓取/聚合/存储/接口，前端做分区展示与刷新操作。

## Architecture & Components

- **Collectors（抓取器）**
  - GitHub：解析 Trending（按 Stars 当日口径）页面或公开接口；不依赖登录态。
  - Twitter：复用 `bytetech` skill 的模式，通过 Chrome DevTools MCP 接管已登录浏览器，优先读取页面上下文中的站内 API 或网络响应，再回退到 DOM 提取。
  - ByteTech：严格对齐 `/Users/bytedance/.openclaw/skills/bytetech`，优先通过页面上下文 API、抓包得到的站内接口响应提取热点文章信息，必要时使用 DOM/meta 回退。
  - 通用步骤：接入已登录浏览器上下文 → 校验是否跳转登录页 → 打开目标页面 → 触发页面内 API 或读取网络响应 → 解析标题/简介/链接 → 去重与截断 → 失败时回退快照。
- **Scheduler（调度器）**
  - CRON (cron,计划任务) 每日一次；支持手动触发；单来源失败不影响其它来源。
  - 产出 `DailyTrendSnapshot`，写入 SQLite。
- **Service 层**
  - 聚合最新快照供页面读取；失败来源走“上次成功快照”回退。
- **API 设计（见 contracts）**
  - `GET /api/trends/{source}/daily`：获取指定来源当日 Top10（含更新时间与失败标记）。
  - `POST /api/refresh`：手动刷新（可选按来源）。
  - `GET /api/status`：返回各来源最近一次成功/失败状态与时间。
- **Security**
  - 浏览器会话仅在本地/受控环境；严禁持久化明文会话；日志全部脱敏。
- **Observability**
  - 结构化日志 + 简单指标（抓取耗时、成功/失败计数、回退命中、使用的提取路径：API / network / DOM）。

## Risks & Mitigations

- 反爬/页面结构变更：封装选择器并做健壮性检测；失败自动回退到快照。
- 与 `bytetech` skill 实现偏离：将采集适配器限制为纯 MCP 模式，并补充会话失效与接口缺失测试。
- 登录态过期：在调度前进行轻量校验；失败时提示人工恢复登录。
- 数据不稳定：保留上次成功快照，保证页面可用性。

## Phase Outputs

- 将在本阶段生成/更新：
  - research.md：技术选型与抓取方案对比
  - data-model.md：TrendSource/TrendingProject/DailyTrendSnapshot/RefreshJob/SourceSession
  - contracts/openapi.yaml：`/api/trends/{source}/daily`、`/api/refresh`、`/api/status`
  - quickstart.md：环境配置、首次抓取、手动刷新、前端预览
