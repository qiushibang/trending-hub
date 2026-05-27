export type AuthStrategy = 'cookie' | 'session' | 'token'

export type SiteProfile = {
  id: string
  name: string
  baseUrl: string
  entryPath: string
  authStrategy: AuthStrategy
  isAuthorized: boolean
  rateLimitPolicy?: string
  createdAt: string
  updatedAt: string
}

export type SessionStatus = 'valid' | 'expired' | 'revoked'

export type SessionCredential = {
  id: string
  siteProfileId: string
  domain: string
  encryptedPayload: string
  expiresAt: string
  lastValidatedAt?: string
  status: SessionStatus
}

export type CaptureRunStatus = 'running' | 'succeeded' | 'failed'

export type CaptureRun = {
  id: string
  siteProfileId: string
  startedAt: string
  endedAt?: string
  status: CaptureRunStatus
  metrics?: string
  errorSummary?: string
}
