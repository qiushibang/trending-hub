const REDACTED_VALUE = '[REDACTED]'

const SENSITIVE_KEYS = [
  'authorization',
  'cookie',
  'set-cookie',
  'token',
  'access_token',
  'refresh_token',
  'id_token',
  'session',
  'sessionid',
  'password',
  'secret',
  'api-key',
  'x-api-key'
]

const SENSITIVE_VALUE_PATTERNS = [
  /bearer\s+[a-z0-9\-._~+/]+=*/i,
  /(?:^|[;&\s])(?:session(?:id)?|token|access_token|refresh_token)=/i
]

const isPlainObject = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

const isSensitiveKey = (key: string): boolean => SENSITIVE_KEYS.includes(key.toLowerCase())

export type SensitiveDataMatch = {
  path: string
  rule: 'key' | 'pattern'
}

export const redactValue = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item))
  }

  if (!isPlainObject(value)) {
    return value
  }

  return Object.entries(value).reduce<Record<string, unknown>>((acc, [key, raw]) => {
    return {
      ...acc,
      [key]: isSensitiveKey(key) ? REDACTED_VALUE : redactValue(raw)
    }
  }, {})
}

export const redactObject = (value: Record<string, unknown>): Record<string, unknown> => {
  return redactValue(value) as Record<string, unknown>
}

export const scanForSensitiveData = (
  value: unknown,
  currentPath = '$',
  parentKey?: string
): SensitiveDataMatch[] => {
  if (Array.isArray(value)) {
    return value.flatMap((item, index) =>
      scanForSensitiveData(item, `${currentPath}[${index}]`, parentKey)
    )
  }

  if (isPlainObject(value)) {
    return Object.entries(value).flatMap(([key, raw]) =>
      scanForSensitiveData(raw, `${currentPath}.${key}`, key)
    )
  }

  if (typeof value !== 'string' || value === REDACTED_VALUE) {
    return []
  }

  if (parentKey && isSensitiveKey(parentKey)) {
    return [{ path: currentPath, rule: 'key' }]
  }

  if (SENSITIVE_VALUE_PATTERNS.some((pattern) => pattern.test(value))) {
    return [{ path: currentPath, rule: 'pattern' }]
  }

  return []
}
