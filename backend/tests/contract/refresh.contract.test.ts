import { describe, expect, it, vi } from 'vitest'

import { createAggregateService } from '../../src/services/aggregateService.js'

const sampleHtml = `
  <article><h2><a href="/vercel/next.js">vercel / next.js</a></h2><p>The React Framework for the Web</p></article>
`

describe('refresh contract', () => {
  it('creates a refresh job with per-source results', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      text: async () => sampleHtml
    })) as unknown as typeof fetch

    const aggregate = createAggregateService()
    const job = await aggregate.refreshMany(['github'], 'manual', fetchMock)

    expect(job.trigger).toBe('manual')
    expect(job.results).toEqual([
      expect.objectContaining({
        source: 'github'
      })
    ])
  })
})
