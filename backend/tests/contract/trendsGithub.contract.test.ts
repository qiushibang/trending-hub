import { describe, expect, it, vi } from 'vitest'

import { createAggregateService } from '../../src/services/aggregateService.js'
import { getLatestSnapshot } from '../../src/services/snapshotService.js'

const sampleHtml = `
  <article><h2><a href="/vercel/next.js">vercel / next.js</a></h2><p>The React Framework for the Web</p></article>
`

describe('trends github contract', () => {
  it('collects and stores a fresh snapshot for github', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      text: async () => sampleHtml
    })) as unknown as typeof fetch

    const aggregate = createAggregateService()
    const snapshot = await aggregate.refreshSource('github', fetchMock)

    expect(snapshot.source).toBe('github')
    expect(snapshot.status).toBe('fresh')
    expect(snapshot.items.length).toBeGreaterThan(0)

    const latest = getLatestSnapshot('github')
    expect(latest?.items[0].title).toContain('vercel / next.js')
  })
})
