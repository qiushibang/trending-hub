export type SessionStatus = 'valid' | 'expired' | 'revoked'

export const checkSessionValidity = (expiresAtIso: string, now = new Date()): boolean => {
  const expiresAt = new Date(expiresAtIso)
  return expiresAt.getTime() > now.getTime()
}

export const deriveSessionStatus = (
  expiresAtIso: string,
  revoked: boolean,
  now = new Date()
): SessionStatus => {
  if (revoked) {
    return 'revoked'
  }

  return checkSessionValidity(expiresAtIso, now) ? 'valid' : 'expired'
}
