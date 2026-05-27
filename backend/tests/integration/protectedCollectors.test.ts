import { describe, expect, it } from 'vitest'

import type { BrowserClient, BrowserNetworkRequest } from '../../src/collectors/browserClient.js'
import { collectByteTechTrending } from '../../src/collectors/bytetechCollector.js'
import { collectTwitterTrending } from '../../src/collectors/twitterCollector.js'

class FakeBrowserClient implements BrowserClient {
  constructor(
    private readonly options: {
      validation?: { valid: boolean; currentUrl: string | null; reason?: string }
      evaluateResults?: Record<string, unknown[]>
      requests?: BrowserNetworkRequest[]
      requestDetails?: Record<string, unknown>
    } = {}
  ) {}

  async validateSession() {
    return (
      this.options.validation ?? {
        valid: true,
        currentUrl: 'https://example.com'
      }
    )
  }

  async openPage(): Promise<void> {}

  async waitFor(): Promise<void> {}

  async evaluate<T>(source: 'twitter' | 'bytetech', script: string): Promise<T> {
    const bucket = this.options.evaluateResults?.[source] ?? []
    const next = bucket.shift()
    if (next === undefined) {
      throw new Error(`missing evaluate result for ${source}: ${script.slice(0, 40)}`)
    }
    return next as T
  }

  async clearNetworkRequests(): Promise<void> {}

  async listNetworkRequests(): Promise<BrowserNetworkRequest[]> {
    return this.options.requests ?? []
  }

  async getNetworkRequest(_source: 'twitter' | 'bytetech', requestId: string): Promise<unknown> {
    return this.options.requestDetails?.[requestId] ?? null
  }
}

describe('protected collectors', () => {
  it('marks ByteTech network path when article feed returns items', async () => {
    process.env.BYTETECH_URL = 'https://bytetech.info/articles?sort=HOTTEST'
    const browserClient = new FakeBrowserClient({
      evaluateResults: {
        bytetech: [
          {
            data: [
              {
                article_info: {
                  article_id: '7619471842051620907',
                  title: 'Spec Coding',
                  generated_summary: 'Spec Coding summary'
                }
              },
              {
                article_info: {
                  article_id: '7619471842051620908',
                  title: 'Harness',
                  generated_summary: 'Harness summary'
                }
              }
            ]
          }
        ]
      }
    })

    const snapshot = await collectByteTechTrending(fetch, new Date('2026-04-14T00:00:00.000Z'), browserClient)

    expect(snapshot.status).toBe('fresh')
    expect(snapshot.capturePath).toBe('network_response')
    expect(snapshot.items).toHaveLength(2)
    expect(snapshot.items[0]?.url).toContain('bytetech.info/articles/')
  })

  it('reads Twitter trends from timeline graphql response', async () => {
    const browserClient = new FakeBrowserClient({
      requests: [
        {
          requestId: 'timeline-1',
          url: 'https://x.com/i/api/graphql/abc/GenericTimelineById',
          status: 200
        }
      ],
      requestDetails: {
        'timeline-1': {
          data: {
            timeline: {
              timeline: {
                instructions: [
                  {
                    entries: [
                      {
                        content: {
                          itemContent: {
                            __typename: 'TimelineTrend',
                            name: 'Ex-S',
                            rank: '1',
                            trend_metadata: {
                              domain_context: 'Entertainment · Trending'
                            },
                            trend_url: {
                              url: 'twitter://search/?query=Ex-S&src=trend_click&pc=true&vertical=trends'
                            }
                          }
                        }
                      }
                    ]
                  }
                ]
              }
            }
          }
        }
      }
    })

    const snapshot = await collectTwitterTrending(fetch, new Date('2026-04-14T00:00:00.000Z'), browserClient)

    expect(snapshot.status).toBe('fresh')
    expect(snapshot.capturePath).toBe('network_response')
    expect(snapshot.items[0]?.title).toBe('Ex-S')
    expect(snapshot.items[0]?.url).toContain('https://x.com/search?q=Ex-S')
  })

  it('falls back to DOM when Twitter network responses have no usable items', async () => {
    const browserClient = new FakeBrowserClient({
      requests: [
        {
          requestId: 'req-1',
          url: 'https://x.com/i/api/graphql/123/GenericTimelineById',
          status: 200
        }
      ],
      requestDetails: {
        'req-1': { data: { empty: true } }
      },
      evaluateResults: {
        twitter: [
          [
            {
              title: 'Interesting launch',
              text: 'Interesting launch https://example.com/launch',
              url: 'https://example.com/launch'
            }
          ]
        ]
      }
    })

    const snapshot = await collectTwitterTrending(fetch, new Date('2026-04-14T00:00:00.000Z'), browserClient)

    expect(snapshot.status).toBe('fresh')
    expect(snapshot.capturePath).toBe('dom_fallback')
    expect(snapshot.items[0]?.url).toBe('https://example.com/launch')
  })

  it('treats login redirect as invalid session', async () => {
    process.env.BYTETECH_URL = 'https://bytetech.info/articles?sort=HOTTEST'
    const browserClient = new FakeBrowserClient({
      validation: {
        valid: false,
        currentUrl: 'https://accounts.feishu.cn/login',
        reason: 'session redirected to login'
      }
    })

    await expect(
      collectByteTechTrending(fetch, new Date('2026-04-14T00:00:00.000Z'), browserClient)
    ).rejects.toThrow('session redirected to login')
  })
})
