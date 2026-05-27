const REDACTED_VALUE = '[REDACTED]'

const SENSITIVE_KEYS = [
  'authorization',
  'cookie',
  'set-cookie',
  'token',
  'access_token',
  'refresh_token',
  'session',
  'sessionid',
  'password',
  'secret'
]

const isPlainObject = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export const redactRecord = (value: Record<string, unknown>): Record<string, unknown> => {
  return Object.entries(value).reduce<Record<string, unknown>>((acc, [key, raw]) => {
    if (Array.isArray(raw)) {
      acc[key] = raw.map((item) =>
        isPlainObject(item) ? redactRecord(item) : item
      )
      return acc
    }

    if (isPlainObject(raw)) {
      acc[key] = redactRecord(raw)
      return acc
    }

    acc[key] = SENSITIVE_KEYS.includes(key.toLowerCase()) ? REDACTED_VALUE : raw
    return acc
  }, {})
}
