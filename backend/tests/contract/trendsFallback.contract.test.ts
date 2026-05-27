import { describe, expect, it } from 'vitest'

import { createAggregateService } from '../../src/services/aggregateService.js'

describe('trends fallback contract', () => {
  it('returns fallback snapshot with previous successful items when source refresh fails', async () => {
    let shouldFail = false
    const aggregate = createAggregateService(undefined, undefined, {
      twitter: async (_fetchImpl, capturedAt = new Date()) => {
        if (shouldFail) {
          throw new Error('protected source collection failed')
        }

        return {
          source: 'twitter',
          date: capturedAt.toISOString().slice(0, 10),
          status: 'fresh',
          capturePath: 'network_response',
          updatedAt: capturedAt.toISOString(),
          items: [
            {
              id: 'tweet-1',
              source: 'twitter',
              title: 'Interesting project thread',
              summary: 'project intro',
              url: 'https://example.com/project',
              rank: 1,
              capturedAt: capturedAt.toISOString()
            }
          ]
        }
      }
    })

    const fresh = await aggregate.refreshSource('twitter')
    shouldFail = true
    const fallback = await aggregate.refreshSource('twitter')

    expect(fresh.status).toBe('fresh')
    expect(fallback.status).toBe('fallback')
    expect(fallback.items).toEqual(fresh.items)
    expect(fallback.capturePath).toBe('network_response')
    expect(fallback.errorMessage).toContain('protected source collection failed')
  })
})
