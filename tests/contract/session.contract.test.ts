import { describe, expect, it } from 'vitest'

import { refreshSessionPayload } from '../../src/core/http/routes/sessionsRefresh.js'
import { validateSessionPayload } from '../../src/core/http/routes/sessionsValidate.js'

describe('session contract', () => {
  it('returns valid envelope for validate endpoint payload', () => {
    const result = validateSessionPayload({
      expiresAt: '2099-01-01T00:00:00.000Z'
    })

    expect(result.success).toBe(true)
    expect(result.data?.status).toBe('valid')
  })

  it('returns refreshed payload for refresh endpoint', async () => {
    const result = await refreshSessionPayload({
      site: 'https://example.com',
      currentStatus: 'expired',
      userAuthorized: true
    })

    expect(result.success).toBe(true)
    expect(result.data?.status).toBe('valid')
  })
})
