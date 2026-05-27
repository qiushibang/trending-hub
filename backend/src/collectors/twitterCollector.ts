import { randomUUID } from 'node:crypto'

import type { DailyTrendSnapshot, TrendingProject } from '../models/types.js'
import type { BrowserClient } from './browserClient.js'
import { createBrowserClient } from './browserClient.js'

const TWITTER_URL = process.env.TWITTER_URL ?? 'https://x.com/explore/tabs/trending'
const normalizeText = (value: string | null | undefined): string =>
  (value ?? '').replace(/\s+/g, ' ').trim()

type TwitterCandidate = {
  text?: string
  url?: string
  title?: string
}

const normalizeArray = <T>(value: unknown): T[] => {
  if (Array.isArray(value)) {
    return value as T[]
  }

  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value)
      return normalizeArray<T>(parsed)
    } catch {
      return []
    }
  }

  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>
    for (const key of ['items', 'data', 'list', 'result']) {
      if (key in record) {
        return normalizeArray<T>(record[key])
      }
    }
    return [value as T]
  }

  return []
}

const unwrapSerializedPayload = (value: unknown): unknown => {
  let current = value
  for (let index = 0; index < 4; index += 1) {
    if (typeof current !== 'string') {
      return current
    }

    let text = current.trim()
    while (`"'`.includes(text[0] ?? '') && `"'`.includes(text[text.length - 1] ?? '')) {
      text = text.slice(1, -1).trim()
    }
    text = text.replace(/\\"/g, '"').replace(/\\'/g, "'").replace(/\\`/g, '`')

    const startIndexes = [text.indexOf('{'), text.indexOf('[')].filter((item) => item >= 0)
    if (startIndexes.length > 0) {
      const start = Math.min(...startIndexes)
      const endObject = text.lastIndexOf('}')
      const endArray = text.lastIndexOf(']')
      const end = Math.max(endObject, endArray)
      if (end > start) {
        text = text.slice(start, end + 1)
      }
    }

    try {
      current = JSON.parse(text)
      continue
    } catch {
      current = text
    }
  }

  return current
}

const toTwitterProject = (
  candidate: TwitterCandidate,
  rank: number,
  capturedAt: Date
): TrendingProject | null => {
  const title = normalizeText(candidate.title || candidate.text)
  const url = normalizeText(candidate.url)
  if (!title || !url) {
    return null
  }

  return {
    id: randomUUID(),
    source: 'twitter',
    title: title.slice(0, 120),
    summary: normalizeText(candidate.text).slice(0, 240),
    url,
    rank,
    capturedAt: capturedAt.toISOString()
  }
}

const dedupeProjects = (items: TrendingProject[]): TrendingProject[] => {
  const seen = new Set<string>()
  return items
    .filter((item) => {
      if (seen.has(item.url)) {
        return false
      }
      seen.add(item.url)
      return true
    })
    .slice(0, 10)
    .map((item, index) => ({ ...item, rank: index + 1 }))
}

const buildTwitterTrendUrl = (rawUrl: string | undefined, fallbackName: string): string => {
  if (rawUrl) {
    const match = rawUrl.match(/query=([^&]+)/)
    if (match?.[1]) {
      return `https://x.com/search?q=${match[1]}&src=trend_click`
    }
  }

  return `https://x.com/search?q=${encodeURIComponent(fallbackName)}&src=trend_click`
}

const collectTwitterNetworkCandidates = (payload: unknown): TwitterCandidate[] => {
  const results: TwitterCandidate[] = []
  const normalizedPayload = unwrapSerializedPayload(payload)
  const visit = (value: unknown) => {
    if (!value || typeof value !== 'object') {
      return
    }

    if (Array.isArray(value)) {
      value.forEach(visit)
      return
    }

    const record = value as Record<string, unknown>
    const itemContent = record.itemContent as Record<string, unknown> | undefined
    if (itemContent?.__typename === 'TimelineTrend') {
      const name = typeof itemContent.name === 'string' ? itemContent.name : undefined
      const rank = typeof itemContent.rank === 'string' ? itemContent.rank : undefined
      const description =
        typeof itemContent.description === 'string'
          ? itemContent.description
          : typeof (itemContent.trend_metadata as Record<string, unknown> | undefined)?.domain_context ===
              'string'
            ? String((itemContent.trend_metadata as Record<string, unknown>).domain_context)
            : undefined
      const trendMetadata = itemContent.trend_metadata as Record<string, unknown> | undefined
      const trendUrlCandidate = itemContent.trend_url ?? trendMetadata?.url
      const trendUrlRecord =
        trendUrlCandidate && typeof trendUrlCandidate === 'object'
          ? (trendUrlCandidate as Record<string, unknown>)
          : undefined
      const trendUrl = typeof trendUrlRecord?.url === 'string' ? trendUrlRecord.url : undefined

      if (name && rank) {
        results.push({
          title: name,
          text: description || `Trending #${rank}`,
          url: buildTwitterTrendUrl(trendUrl, name)
        })
      }
    }

    const legacy = (record.legacy as Record<string, unknown> | undefined) ?? record
    const fullText = typeof legacy.full_text === 'string' ? legacy.full_text : undefined
    const urls = Array.isArray((legacy.entities as Record<string, unknown> | undefined)?.urls)
      ? (((legacy.entities as Record<string, unknown>).urls as unknown[]) ?? [])
      : []

    for (const urlEntry of urls) {
      const urlRecord = urlEntry as Record<string, unknown>
      const expandedUrl =
        typeof urlRecord.expanded_url === 'string' ? urlRecord.expanded_url : undefined
      if (expandedUrl && !expandedUrl.includes('x.com') && !expandedUrl.includes('twitter.com')) {
        results.push({
          text: fullText,
          title: fullText,
          url: expandedUrl
        })
      }
    }

    Object.values(record).forEach(visit)
  }

  visit(normalizedPayload)

  if (results.length === 0 && typeof normalizedPayload === 'string') {
    for (const block of normalizedPayload.split('"__typename":"TimelineTrend"').slice(1)) {
      const description = block.match(/"description":"([^"]*)"/)?.[1] ?? ''
      const name = block.match(/"name":"([^"]+)"/)?.[1] ?? ''
      const rank = block.match(/"rank":"([^"]+)"/)?.[1] ?? ''
      const trendUrl = block.match(/"trend_url":\{"url":"([^"]+)"/)?.[1]
      if (!name || !rank) {
        continue
      }
      results.push({
        title: name,
        text: description || `Trending #${rank}`,
        url: buildTwitterTrendUrl(trendUrl, name)
      })
    }
  }

  return results
}

const extractTwitterDomFallback = async (
  browserClient: BrowserClient,
  capturedAt: Date
): Promise<TrendingProject[]> => {
  const cards = normalizeArray<{ title: string; text: string; url: string }>(
    await browserClient.evaluate<unknown>(
      'twitter',
      `
        (() => {
          const text = (document.body?.innerText || '').split('\\n').map((line) => line.trim()).filter(Boolean);
          const rows = [];
          for (let i = 0; i < text.length; i += 1) {
            const current = text[i];
            const next = text[i + 1] || '';
            const next2 = text[i + 2] || '';
            if (/^\\d+$/.test(current) && next === '·' && /Trending/.test(next2)) {
              const title = text[i + 3] || '';
              if (!title || /See new posts|Explore/.test(title)) {
                continue;
              }
              rows.push({
                title,
                text: next2,
                url: 'https://x.com/search?q=' + encodeURIComponent(title) + '&src=trend_click'
              });
            }
          }
          return JSON.stringify(rows.slice(0, 20));
        })()
      `
    )
  )

  return dedupeProjects(
    cards
      .map((item, index) => toTwitterProject(item, index + 1, capturedAt))
      .filter((item): item is TrendingProject => item !== null)
  )
}

export const collectTwitterTrending = async (
  _fetchImpl: typeof fetch = fetch,
  capturedAt = new Date(),
  browserClient: BrowserClient = createBrowserClient()
): Promise<DailyTrendSnapshot> => {
  const validation = await browserClient.validateSession('twitter', TWITTER_URL)

  if (!validation.valid) {
    throw new Error(`twitter session invalid: ${validation.reason ?? 'unknown reason'}`)
  }

  await browserClient.clearNetworkRequests('twitter')
  await browserClient.openPage('twitter', TWITTER_URL)
  await browserClient.waitFor('twitter', '2500')

  const requests = await browserClient.listNetworkRequests('twitter', {
    filter: '/graphql/',
    type: 'xhr,fetch',
    status: '2xx'
  })

  const networkItems = dedupeProjects(
    (
      await Promise.all(
        [...requests]
          .reverse()
          .filter((request) => {
            const url = request.url ?? ''
            return url.includes('/GenericTimelineById') || url.includes('/ExplorePage')
          })
          .slice(0, 6)
          .map(async (request) => {
          const requestId = request.requestId || request.reqid || request.id
          if (!requestId) {
            return []
          }

          const detail = await browserClient.getNetworkRequest('twitter', requestId)
          return collectTwitterNetworkCandidates(detail)
        })
      )
    )
      .flat()
      .map((item, index) => toTwitterProject(item, index + 1, capturedAt))
      .filter((item): item is TrendingProject => item !== null)
  )

  if (networkItems.length > 0) {
    return {
      source: 'twitter',
      date: capturedAt.toISOString().slice(0, 10),
      status: 'fresh',
      capturePath: 'network_response',
      updatedAt: capturedAt.toISOString(),
      items: networkItems
    }
  }

  const fallbackItems = await extractTwitterDomFallback(browserClient, capturedAt)
  if (fallbackItems.length === 0) {
    throw new Error('twitter collectors produced no items')
  }

  return {
    source: 'twitter',
    date: capturedAt.toISOString().slice(0, 10),
    status: 'fresh',
    capturePath: 'dom_fallback',
    updatedAt: capturedAt.toISOString(),
    items: fallbackItems
  }
}
