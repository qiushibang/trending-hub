# Trending Hub

实时聚合 GitHub Trending、Twitter/X 和 ByteTech 的每日技术热点，提供暗/亮双主题的精致阅读体验。

<p align="center">
  <img src="docs/images/screenshot-dark.png" alt="Trending Hub 暗色主题" width="49%" />
  <img src="docs/images/screenshot-light.png" alt="Trending Hub 亮色主题" width="49%" />
</p>

## 特性

- **多源聚合** — 同时抓取 GitHub Trending、Twitter/X 趋势、ByteTech 热文，每日 Top 10
- **暗/亮双主题** — 使用 CSS 自定义属性实现，一键切换，偏好自动持久化到 localStorage
- **智能抓取** — Twitter 和 ByteTech 通过 Chrome DevTools Protocol (CDP) 直连浏览器，复用用户登录态
- **多重 fallback** — API 抓取 → 网络请求解析 → DOM 提取，层层回退确保数据可用
- **零框架前端** — 纯 TypeScript 服务端渲染 HTML，内联 CSS + 原生 JS，无运行时依赖
- **CDP 直连** — 自动发现 Chrome/Edge 远程调试端口，macOS 下自动点击授权弹窗

## 技术栈

| 层面 | 技术 |
|------|------|
| 语言 | TypeScript 6.0 (ES2022, ESM) |
| 运行时 | Node.js 24 (仅 `node:http`、`node:crypto` 等内置模块) |
| 前端 | 服务端渲染 (TS 模板字面量) + 原生 JS |
| 浏览器通信 | Chrome DevTools Protocol (WebSocket 直连) |
| 日志 | Pino |
| 校验 | Zod |
| 测试 | Vitest |
| 构建 | TypeScript Compiler (`tsc`) |

## 快速开始

### 前置条件

- Node.js >= 22
- Chrome 或 Microsoft Edge 浏览器
- （Twitter/ByteTech 抓取需要）已登录对应网站的浏览器

### 安装

```bash
git clone https://github.com/YOUR_USERNAME/trending-hub.git
cd trending-hub
npm install
npm run build
```

### 配置

```bash
# 必填：加密密钥（至少 16 字符）
export ENCRYPTION_KEY="your-secret-key-at-least-16-chars"

# ByteTech 抓取需要
export BYTETECH_URL="https://bytetech.info/articles?sort=HOTTEST"

# 可选：Twitter trending 页面
export TWITTER_URL="https://x.com/explore/tabs/trending"
```

### 启用 Chrome 远程调试

在浏览器地址栏输入 `chrome://inspect/#remote-debugging`，勾选 **"Allow remote debugging for this browser instance"**。

### 启动

```bash
npm run build
ENCRYPTION_KEY=your-key BYTETECH_URL="https://bytetech.info/articles?sort=HOTTEST" node dist/src/cli/index.js
```

访问 **http://localhost:8787** 查看首页。

## 项目结构

```
trending-hub/
├── backend/                    # 后端服务
│   └── src/
│       ├── server.ts           # HTTP 服务器入口 (纯 node:http)
│       ├── api/                # 路由处理器 (refresh, status, trendsGithub)
│       ├── browser/            # CDP 客户端 (WebSocket 直连 Chrome)
│       ├── collectors/         # 各平台采集器
│       │   ├── githubCollector.ts    # GitHub Trending (公开 HTTP)
│       │   ├── twitterCollector.ts   # Twitter/X (CDP + GraphQL)
│       │   └── bytetechCollector.ts  # ByteTech (CDP + 内网 API)
│       ├── models/             # 领域类型
│       ├── repositories/       # 内存数据存储
│       ├── schedulers/         # 定时任务
│       └── services/           # 业务编排 (聚合、快照、fallback)
├── frontend/                   # 前端 SSR
│   └── src/
│       ├── pages/Home.ts       # 首页渲染 (完整 HTML 字符串)
│       └── services/api.ts     # 客户端脚本 (刷新、状态轮询、主题切换)
├── src/                        # CLI 入口
│   └── cli/index.ts            # 统一入口 (server / capture 命令)
├── docs/images/                # 文档截图
├── specs/                      # 需求规格 (SDD 流程产物)
├── tests/                      # 测试目录
└── tsconfig.json
```

## API 接口

| 方法 | 路径 | 说明 |
|------|------|------|
| `GET` | `/` | 首页 (SSR 渲染) |
| `GET` | `/health` | 健康检查 |
| `GET` | `/api/trends/github/daily` | GitHub 每日趋势 |
| `POST` | `/api/refresh` | 手动刷新全部来源 |
| `GET` | `/api/status` | 各来源状态概览 |

### 响应格式

所有 API 使用统一的 JSON 信封格式：

```json
{
  "success": true,
  "data": { ... },
  "error": null,
  "metadata": { ... }
}
```

## 数据采集流程

```
用户请求刷新
    │
    ▼
AggregateService.refreshMany()
    │
    ├──► GitHub Collector ──► HTTP fetch github.com/trending ──► HTML 解析
    │
    ├──► Twitter Collector ──► CDP 导航至 x.com
    │                          ├── 优先：网络请求捕获 GraphQL 响应
    │                          └── 回退：DOM 提取
    │
    └──► ByteTech Collector ─► CDP 导航至 bytetech.info
                               ├── 优先：页面内 eval 调用内网 API
                               └── 回退：DOM 提取

采集失败时 → 自动回退至上一次成功快照 (status: 'fallback')
```

## 环境变量

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `ENCRYPTION_KEY` | **必填** | 加密密钥（至少 16 字符） |
| `PORT` | `8787` | HTTP 服务端口 |
| `BYTETECH_URL` | - | ByteTech 文章页 URL |
| `TWITTER_URL` | `https://x.com/explore/tabs/trending` | Twitter 趋势页 URL |
| `SOURCES` | `github,twitter,bytetech` | 启用的来源列表 |
| `LOG_LEVEL` | `info` | 日志级别 |

## 许可

MIT License