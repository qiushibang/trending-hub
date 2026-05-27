import { describe, expect, it } from 'vitest'

import { scoreCandidate } from '../../../src/core/replay/candidateScorer.js'

describe('candidateScoring', () => {
  it('scores replayable API candidate higher than non-business path', () => {
    const high = scoreCandidate({
      method: 'GET',
      pathTemplate: '/api/items',
      replayed: true,
      status: 'valid'
    })
    const low = scoreCandidate({
      method: 'GET',
      pathTemplate: '/assets/app.js',
      replayed: false,
      status: 'expired'
    })

    expect(high).toBeGreaterThan(low)
  })
})
