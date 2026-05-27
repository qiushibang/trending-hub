export const FETCH_TIMEOUT_MS = 5000

export const fetchWithTimeout = async (
  url: string,
  options: RequestInit = {},
  fetchImpl: typeof fetch = fetch
) => {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)

  try {
    return await fetchImpl(url, {
      ...options,
      signal: controller.signal
    })
  } finally {
    clearTimeout(timeout)
  }
}
