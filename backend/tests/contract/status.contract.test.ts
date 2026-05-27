import { describe, expect, it, vi } from 'vitest'

import { createAggregateService } from '../../src/services/aggregateService.js'

const sampleHtml = `
  <article><h2><a href="/vercel/next.js">vercel / next.js</a></h2><p>The React Framework for the Web</p></article>
`

describe('status contract', () => {
  it('returns per-source status after refresh', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      text: async () => sampleHtml
    })) as unknown as typeof fetch

    const aggregate = createAggregateService()
    await aggregate.refreshSource('github', fetchMock)

    const result = aggregate.getStatus()

    expect(result).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          source: 'github',
          lastStatus: 'fresh'
        })
      ])
    )
  })
})
