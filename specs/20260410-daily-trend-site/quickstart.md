# Quickstart: 20260410-daily-trend-site

## Prerequisites

- Node.js 20+
- Chrome DevTools MCP (model context protocol,模型上下文协议) 可用
- `mcporter` 已配置 `chrome-devtools` server
- 本地 Chrome 已登录 Twitter 与 ByteTech
- Chrome 可被 Chrome DevTools MCP (model context protocol,模型上下文协议) 复用访问

## 1. 配置环境

```bash
export CHROME_DEBUG_URL=http://127.0.0.1:9222
export CHROME_DEVTOOLS_MCP_SERVER=chrome-devtools
export DATA_DIR=.data
export ENCRYPTION_KEY=0123456789abcdef
export SOURCES=github,twitter,bytetech
```

## 2. 启动后端与前端

```bash
npm run build
ENCRYPTION_KEY=0123456789abcdef node dist/src/cli/index.js
```

- 后端负责抓取、聚合、快照与状态 API (application programming interface,应用程序接口)
- 前端负责三分区展示与手动刷新按钮
- 默认访问地址：`http://localhost:8787/`

## 2.1 验证受保护来源采集链路

```bash
mcporter call chrome-devtools.list_pages
```

- `ByteTech` / `Twitter` 采集必须与 `/Users/bytedance/.openclaw/skills/bytetech` 一致
- 优先验证 MCP (model context protocol,模型上下文协议) 与本地 Chrome 登录态可用，再启动服务

## 3. 查看每日榜单

- 访问首页，查看：
  - GitHub Top 10
  - Twitter Top 10
  - ByteTech Top 10
- 每条内容包含标题、介绍、原始链接、来源与更新时间

## 4. 手动刷新

```bash
curl -X POST http://localhost:8787/api/refresh
```

可选单源刷新：

```bash
curl -X POST http://localhost:8787/api/refresh \
  -H 'content-type: application/json' \
  -d '{"source":"twitter"}'
```

## 5. 查看状态

```bash
curl http://localhost:8787/api/status
```

- 若 Twitter / ByteTech 登录态失效：
  - 页面显示“更新失败”
  - 保留上一次成功快照
  - 运维侧应优先检查 `mcporter` 与本地 Chrome 登录态，而不是仅检查 `CHROME_DEBUG_URL`

## 6. 验收重点

- 首页三分区均可展示数据
- 定时任务每日更新一次
- 手动刷新可触发新的抓取任务
- 登录态失效时页面不空白，保留旧数据并显示失败状态
