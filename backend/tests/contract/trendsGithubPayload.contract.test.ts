import { describe, expect, it } from 'vitest'

import { githubTrendsPayload } from '../../src/api/trendsGithub.js'

describe('trends github payload contract', () => {
  it('returns response envelope with a github daily snapshot', () => {
    const result = githubTrendsPayload({
      source: 'github',
      date: '2026-04-10',
      status: 'fresh',
      updatedAt: '2026-04-10T10:00:00.000Z',
      items: [
        {
          id: 'p1',
          source: 'github',
          title: 'vercel / next.js',
          summary: 'The React Framework for the Web',
          url: 'https://github.com/vercel/next.js',
          rank: 1,
          capturedAt: '2026-04-10T10:00:00.000Z'
        }
      ]
    })

    expect(result.success).toBe(true)
    expect(result.data).toEqual({
      source: 'github',
      date: '2026-04-10',
      status: 'fresh',
      updatedAt: '2026-04-10T10:00:00.000Z',
      items: [
        {
          id: 'p1',
          source: 'github',
          title: 'vercel / next.js',
          summary: 'The React Framework for the Web',
          url: 'https://github.com/vercel/next.js',
          rank: 1,
          capturedAt: '2026-04-10T10:00:00.000Z'
        }
      ]
    })
    expect(result.error).toBeNull()
  })
})
