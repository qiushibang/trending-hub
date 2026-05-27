# Quickstart: 20260409-devtools-capture-interfaces

## Prerequisites

- Node.js 20+
- Chrome DevTools MCP 已安装
- Google Chrome 已开启远程调试（例如 `--remote-debugging-port=9222`）
- 已授权目标站点账号并可在本机浏览器保持登录态

## 1. 配置环境变量

```bash
export CHROME_DEBUG_URL=http://127.0.0.1:9222
export DATA_DIR=.data
export ENCRYPTION_KEY=0123456789abcdef
export ALLOWED_SITES=https://example.com
```

- `CHROME_DEBUG_URL`：本机 Chrome 远程调试地址
- `DATA_DIR`：本地数据目录
- `ENCRYPTION_KEY`：会话加密密钥，长度至少 16
- `ALLOWED_SITES`：授权站点白名单，多个站点以逗号分隔

## 2. 构建项目

```bash
npm run build
```

预期结果：
- 成功生成 `dist/` 构建产物
- 无 TypeScript 编译错误

## 3. 执行一次采集任务

```bash
node dist/src/cli/index.js capture
```

预期结果：
- 标准输出返回统一响应结构：`success/data/error`
- `data.candidates` 至少包含 1 条经 PATH 过滤与模板化后的候选接口

示例输出：

```json
{
  "success": true,
  "data": {
    "candidates": [
      {
        "method": "GET",
        "pathTemplate": "/api/items",
        "status": 200
      }
    ]
  },
  "error": null
}
```

## 4. 验证会话与重放契约

```bash
npm test -- tests/contract
```

覆盖内容：
- `POST /api/sessions/validate`
- `POST /api/sessions/refresh`
- `GET /api/candidates`
- `GET /api/capture/runs/{runId}`
- `POST /api/candidates/{candidateId}/replay`

## 5. 执行完整测试回归

```bash
npm test
```

验收重点：
- 脱敏扫描用例通过
- 性能阈值告警计算通过
- Contract 与 `contracts/openapi.yaml` 的响应结构一致

## 6. 当前验证记录

本 quickstart 已按以下链路验证：

```bash
npm run build
node dist/src/cli/index.js capture
npm test -- tests/contract
npm test
```
