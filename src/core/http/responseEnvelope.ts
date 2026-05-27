export type ResponseEnvelope<T> = {
  success: boolean
  data: T | null
  error: string | null
  metadata?: Record<string, unknown>
}

export const ok = <T>(data: T, metadata?: Record<string, unknown>): ResponseEnvelope<T> => ({
  success: true,
  data,
  error: null,
  metadata
})

export const fail = (
  error: string,
  metadata?: Record<string, unknown>
): ResponseEnvelope<null> => ({
  success: false,
  data: null,
  error,
  metadata
})
