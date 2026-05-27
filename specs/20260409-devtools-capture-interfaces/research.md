# Research: 20260409-devtools-capture-interfaces

## Decision 1: 浏览器自动化与抓包通道

- **Decision**: 采用 CDP（Chrome DevTools Protocol）直连模式进行网络监听与抓包，
  由 CLI 负责任务编排与结果落盘。
- **Rationale**: 用户已具备 chrome devtools mcp 与远程调试环境，CDP 能获取完整请求上下文，
  对“自动进入网站 + 收集请求抓包”最直接。
- **Alternatives considered**:
  - Playwright 代理抓包：可行，但在已有 DevTools MCP 前提下多一层抽象。
  - 系统级代理抓包：覆盖面大，但部署复杂、噪声高。

## Decision 2: PATH 过滤与接口清洗策略

- **Decision**: 使用“两阶段过滤”：规则过滤（静态资源/追踪请求剔除）+
  Agent 语义评分（业务相关性、可重放性、字段完整度）。
- **Rationale**: 纯规则易漏掉动态业务接口，纯 LLM 易不稳定；两阶段可平衡稳定性与召回率。
- **Alternatives considered**:
  - 仅规则：精度稳定但召回不足。
  - 仅 Agent 推断：灵活但可解释性和一致性较弱。

## Decision 3: 登录态与会话刷新机制

- **Decision**: 采用“先校验再刷新”的会话策略：调用前进行会话探测；
  失效时走用户授权会话刷新流程，刷新后仅域名内注入。
- **Rationale**: 满足“Cookie/Session 是核心难点”的需求，同时避免跨站滥用与合规风险。
- **Alternatives considered**:
  - 统一账号密码登录：站点差异大且维护成本高。
  - 直接复用全局 Cookie：风险高，不符合最小权限原则。

## Decision 4: 存储与安全控制

- **Decision**: 元数据使用 SQLite，本地凭据使用加密文件存储（域名绑定 + TTL + 轮换）。
- **Rationale**: 本地工具链场景下实现简单、可审计、可迁移。
- **Alternatives considered**:
  - 全内存：重启丢失任务态，不利复盘。
  - 外部数据库：初期运维成本高。

## Decision 5: 可观测与验证指标

- **Decision**: 建立统一指标：采集成功率、接口重放成功率、会话刷新次数、
  受限接口占比、脱敏命中率。
- **Rationale**: 与 spec 中成功标准直接对应，支持门禁与回归比较。
- **Alternatives considered**:
  - 仅日志不做指标：可读性差，难以自动验收。

## Decision 6: 测试策略（TDD）

- **Decision**: 单元测试覆盖过滤/清洗/会话状态机；集成测试覆盖 DevTools 连接、
  会话刷新、接口重放；契约测试覆盖输出 JSON 结构与 openapi 一致性。
- **Rationale**: 与宪章 TDD 与可追溯要求一致，能在高频改动下控制回归风险。
- **Alternatives considered**:
  - 仅 E2E：定位问题慢，反馈成本高。
  - 仅单元：对真实浏览器与鉴权链路覆盖不足。
