export const assertAuthorizedSite = (baseUrl: string, allowedSites: string[]): void => {
  const normalized = new URL(baseUrl).origin
  const allowedSet = new Set(allowedSites.map((site) => new URL(site).origin))
  if (!allowedSet.has(normalized)) {
    throw new Error(`Site is not authorized: ${normalized}`)
  }
}
