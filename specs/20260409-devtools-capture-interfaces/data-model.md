# Data Model: 20260409-devtools-capture-interfaces

## 1) SiteProfile

- **Purpose**: 描述一个被授权采集的网站配置与站点级规则。
- **Fields**:
  - `id` (string, UUID)
  - `name` (string, required)
  - `baseUrl` (string, required, URL)
  - `entryPath` (string, required)
  - `authStrategy` (enum: `cookie` | `session` | `token`, required)
  - `isAuthorized` (boolean, required)
  - `rateLimitPolicy` (json, optional)
  - `createdAt` (datetime, required)
  - `updatedAt` (datetime, required)
- **Validation Rules**:
  - `baseUrl` 必须为 https。
  - `isAuthorized=false` 时禁止触发采集任务。

## 2) SessionCredential

- **Purpose**: 存储域名绑定的会话凭据与有效性状态。
- **Fields**:
  - `id` (string, UUID)
  - `siteProfileId` (string, FK → SiteProfile.id)
  - `domain` (string, required)
  - `encryptedPayload` (string, required)
  - `expiresAt` (datetime, required)
  - `lastValidatedAt` (datetime, optional)
  - `status` (enum: `valid` | `expired` | `revoked`, required)
- **Validation Rules**:
  - `domain` 必须与 SiteProfile.baseUrl 主域一致。
  - `expiresAt <= now` 时状态必须可转为 `expired`。
- **State Transitions**:
  - `valid -> expired`（过期探测）
  - `expired -> valid`（用户授权刷新成功）
  - `valid|expired -> revoked`（用户主动失效）

## 3) CaptureRun

- **Purpose**: 一次抓包与接口沉淀任务的执行记录。
- **Fields**:
  - `id` (string, UUID)
  - `siteProfileId` (string, FK)
  - `startedAt` (datetime, required)
  - `endedAt` (datetime, optional)
  - `status` (enum: `running` | `succeeded` | `failed`, required)
  - `metrics` (json: successRate, replaySuccessRate, sessionRefreshCount)
  - `errorSummary` (string, optional)
- **Validation Rules**:
  - `endedAt` 在 `succeeded/failed` 时必填。

## 4) CapturedRequest

- **Purpose**: 网络抓包原始请求记录。
- **Fields**:
  - `id` (string, UUID)
  - `captureRunId` (string, FK → CaptureRun.id)
  - `method` (string, required)
  - `rawPath` (string, required)
  - `normalizedPath` (string, required)
  - `statusCode` (int, required)
  - `contentType` (string, optional)
  - `sampleHeaders` (json, optional, 脱敏)
  - `sampleQuery` (json, optional)
  - `responseSample` (json, optional, 脱敏)
  - `capturedAt` (datetime, required)
- **Validation Rules**:
  - `method` 必须在 `GET/POST/PUT/PATCH/DELETE`。
  - `sampleHeaders/responseSample` 写入前必须脱敏。

## 5) ApiCandidate

- **Purpose**: 清洗后的可复用候选接口。
- **Fields**:
  - `id` (string, UUID)
  - `siteProfileId` (string, FK)
  - `captureRunId` (string, FK)
  - `method` (string, required)
  - `pathTemplate` (string, required)
  - `authType` (enum: `cookie` | `session` | `token`, required)
  - `responseSchemaHint` (json, optional)
  - `confidenceScore` (number, 0-1, required)
  - `riskTags` (string[], optional)
  - `isReplayable` (boolean, required)
  - `createdAt` (datetime, required)
- **Validation Rules**:
  - `confidenceScore` 必须在 [0,1]。
  - `isReplayable=true` 必须有一次成功重放记录。

## Relationships

- SiteProfile 1---N SessionCredential
- SiteProfile 1---N CaptureRun
- CaptureRun 1---N CapturedRequest
- CaptureRun 1---N ApiCandidate
- SiteProfile 1---N ApiCandidate
