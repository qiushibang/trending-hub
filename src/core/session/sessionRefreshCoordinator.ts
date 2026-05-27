import { createTraceContext, logger } from '../../observability/logger.js'

type RefreshInput = {
  site: string
  currentStatus: 'valid' | 'expired' | 'revoked'
  userAuthorized: boolean
}

type RefreshResult = {
  refreshed: boolean
  status: 'valid' | 'expired' | 'revoked'
  reason: string | null
}

export const refreshSessionWithAuthorization = async (
  input: RefreshInput
): Promise<RefreshResult> => {
  const trace = createTraceContext('session.refresh', {
    site: input.site,
    currentStatus: input.currentStatus,
    userAuthorized: input.userAuthorized
  })

  logger.info({ ...trace, event: 'session_refresh_started' })

  if (input.currentStatus === 'valid') {
    const result = { refreshed: false, status: 'valid' as const, reason: null }
    logger.info({ ...trace, event: 'session_refresh_skipped', reason: 'ALREADY_VALID' })
    return result
  }

  if (!input.userAuthorized) {
    const result = {
      refreshed: false,
      status: input.currentStatus,
      reason: 'USER_AUTH_REQUIRED'
    }
    logger.warn({ ...trace, event: 'session_refresh_blocked', reason: result.reason })
    return result
  }

  const result = {
    refreshed: true,
    status: 'valid' as const,
    reason: null
  }

  logger.info({ ...trace, event: 'session_refresh_completed', refreshed: true })
  return result
}
