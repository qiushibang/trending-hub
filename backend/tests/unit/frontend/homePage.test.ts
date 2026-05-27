import { describe, expect, it } from 'vitest'

import { renderHomePage } from '../../../../frontend/src/pages/Home.js'

describe('home page renderer', () => {
  it('renders three source sections and github items', () => {
    const html = renderHomePage({
      snapshots: {
        github: {
          source: 'github',
          date: '2026-04-10',
          status: 'fresh',
          updatedAt: '2026-04-10T10:00:00.000Z',
          items: [
            {
              id: '1',
              source: 'github',
              title: 'vercel / next.js',
              summary: 'The React Framework for the Web',
              url: 'https://github.com/vercel/next.js',
              rank: 1,
              capturedAt: '2026-04-10T10:00:00.000Z'
            }
          ]
        },
        twitter: null,
        bytetech: null
      }
    })

    expect(html).toContain('每日热点项目聚合网站')
    expect(html).toContain('GitHub Trending')
    expect(html).toContain('Twitter/X')
    expect(html).toContain('ByteTech')
    expect(html).toContain('vercel / next.js')
  })

  it('renders fallback and empty states correctly', () => {
    const html = renderHomePage({
      snapshots: {
        github: null,
        twitter: {
          source: 'twitter',
          date: '2026-04-10',
          status: 'fallback',
          updatedAt: '2026-04-10T10:00:00.000Z',
          errorMessage: 'twitter session expired',
          items: []
        },
        bytetech: {
          source: 'bytetech',
          date: '2026-04-10',
          status: 'failed',
          updatedAt: '2026-04-10T10:00:00.000Z',
          errorMessage: 'bytetech session expired',
          items: []
        }
      }
    })

    expect(html).toContain('未抓取')
    expect(html).toContain('回退展示')
    expect(html).toContain('抓取失败')
    expect(html).toContain('twitter session expired')
    expect(html).toContain('bytetech session expired')
  })
})
