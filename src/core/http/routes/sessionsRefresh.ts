import { refreshSessionWithAuthorization } from '../../session/sessionRefreshCoordinator.js'
import { ok } from '../responseEnvelope.js'

type RefreshPayload = {
  site: string
  currentStatus: 'valid' | 'expired' | 'revoked'
  userAuthorized: boolean
}

export const refreshSessionPayload = async (payload: RefreshPayload) => {
  const result = await refreshSessionWithAuthorization(payload)
  return ok(result)
}
