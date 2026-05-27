import { deriveSessionStatus } from '../../session/sessionProbe.js'
import { ok } from '../responseEnvelope.js'

type ValidatePayload = {
  expiresAt: string
  revoked?: boolean
}

export const validateSessionPayload = (payload: ValidatePayload) => {
  const status = deriveSessionStatus(payload.expiresAt, Boolean(payload.revoked))
  return ok({ status, isValid: status === 'valid' })
}
