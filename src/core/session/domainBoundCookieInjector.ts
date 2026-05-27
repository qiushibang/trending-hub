export const assertDomainMatch = (requestUrl: string, allowedDomain: string): void => {
  const requestHost = new URL(requestUrl).hostname
  const allowedHost = new URL(allowedDomain).hostname

  if (requestHost !== allowedHost) {
    throw new Error(`Domain mismatch: ${requestHost} !== ${allowedHost}`)
  }
}

export const injectDomainBoundCookie = (
  requestUrl: string,
  cookieHeader: string,
  allowedDomain: string
): Record<string, string> => {
  assertDomainMatch(requestUrl, allowedDomain)
  return {
    cookie: cookieHeader
  }
}
