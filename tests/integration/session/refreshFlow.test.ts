import { describe, expect, it } from 'vitest'

import { refreshSessionWithAuthorization } from '../../../src/core/session/sessionRefreshCoordinator.js'

describe('refreshFlow', () => {
  it('refreshes expired session when user authorizes', async () => {
    const result = await refreshSessionWithAuthorization({
      site: 'https://example.com',
      currentStatus: 'expired',
      userAuthorized: true
    })

    expect(result.refreshed).toBe(true)
    expect(result.status).toBe('valid')
  })
})
