import { describe, expect, it } from 'vitest'

import { listCandidatesPayload } from '../../src/core/http/routes/candidates.js'

describe('candidates contract', () => {
  it('returns response envelope with candidate list payload', () => {
    const result = listCandidatesPayload('run-1')

    expect(result.success).toBe(true)
    expect(result.data).toEqual({
      captureRunId: 'run-1',
      candidates: [
        {
          id: 'candidate-1',
          method: 'GET',
          pathTemplate: '/api/items',
          authType: 'cookie',
          confidenceScore: 0.9
        }
      ]
    })
    expect(result.metadata).toEqual({ total: 1 })
  })
})
