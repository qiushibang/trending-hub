# Data Model: 20260410-daily-trend-site

## 1) TrendSource

- **Purpose**: 定义热点来源及抓取/调度策略。
- **Fields**:
  - `id` (string, UUID)
  - `name` (enum: `github` | `twitter` | `bytetech`, required)
  - `needsLogin` (boolean, required)
  - `acquisitionMode` (enum: `public_fetch` | `mcp_api` | `mcp_dom_fallback`, required)
  - `browserSessionName` (string, optional)
  - `entryUrl` (string, optional)
  - `rankPolicy` (string, e.g., `official`, required)
  - `scheduleCron` (string, optional)
  - `createdAt` (datetime, required)
  - `updatedAt` (datetime, required)

## 2) TrendingProject

- **Purpose**: 单条热点项目。
- **Fields**:
  - `id` (string, UUID)
  - `source` (enum: `github` | `twitter` | `bytetech`, required)
  - `title` (string, required)
  - `summary` (string, optional)
  - `url` (string, required, URL)
  - `rank` (integer, 1-10, required)
  - `capturedAt` (datetime, required)
  - `snapshotId` (string, FK → DailyTrendSnapshot.id)

## 3) DailyTrendSnapshot

- **Purpose**: 某来源某天的 Top 10 快照（含失败/回退信息）。
- **Fields**:
  - `id` (string, UUID)
  - `source` (enum: `github` | `twitter` | `bytetech`, required)
  - `date` (date, required)
  - `status` (enum: `fresh` | `fallback` | `failed`, required)
  - `capturePath` (enum: `public_fetch` | `page_api` | `network_response` | `dom_fallback`, optional)
  - `updatedAt` (datetime, required)
  - `errorMessage` (string, optional)
  - `items` (array of TrendingProject, length ≤ 10)

## 4) RefreshJob

- **Purpose**: 一次自动/手动刷新任务的执行记录。
- **Fields**:
  - `id` (string, UUID)
  - `trigger` (enum: `cron` | `manual`, required)
  - `startedAt` (datetime, required)
  - `endedAt` (datetime, optional)
  - `results` (json: per-source success/failed/fallback with messages)

## 5) SourceSession

- **Purpose**: 需要登录态来源的浏览器会话状态。
- **Fields**:
  - `id` (string, UUID)
  - `source` (enum: `twitter` | `bytetech`, required)
  - `browserSessionName` (string, required)
  - `connectionMode` (enum: `chrome_devtools_mcp` | `agent_browser`, required)
  - `lastValidatedAt` (datetime, optional)
  - `status` (enum: `valid` | `expired`, required)
  - `invalidDetectedBy` (enum: `login_redirect` | `missing_network_response` | `manual`, optional)
  - `notes` (string, optional)

## Relationships

- TrendSource 1 --- N DailyTrendSnapshot
- DailyTrendSnapshot 1 --- N TrendingProject
- RefreshJob 1 --- N DailyTrendSnapshot (通过关联映射)
- SourceSession 1 --- 1 TrendSource（需要登录的来源）
