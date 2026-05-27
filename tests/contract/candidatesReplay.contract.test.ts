import { describe, expect, it } from 'vitest'

import { replayCandidateRoute } from '../../src/core/http/routes/candidatesReplay.js'

describe('candidates replay contract', () => {
  it('returns response envelope with replay result', async () => {
    const result = await replayCandidateRoute({
      candidateId: 'c1',
      requestUrl: 'https://example.com/api/items',
      expiresAt: '2099-01-01T00:00:00.000Z'
    })

    expect(result.success).toBe(true)
    expect(result.data?.candidateId).toBe('c1')
  })
})
