import { randomUUID } from 'node:crypto'

import type { DailyTrendSnapshot, TrendingProject } from '../models/types.js'
import type { BrowserClient } from './browserClient.js'
import { createBrowserClient } from './browserClient.js'

const ARTICLE_ORIGIN = 'https://bytetech.info'

const getByteTechUrl = (): string => process.env.BYTETECH_URL?.trim() ?? ''

type ByteTechArticleMeta = {
  articleId: string
  title?: string
  summary?: string
  url?: string
}

const isNumericKeyDict = (value: Record<string, unknown>): boolean => {
  const keys = Object.keys(value)
  if (keys.length === 0) return false
  return keys.every((k) => /^\d+$/.test(k))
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
    if (isNumericKeyDict(record)) {
      return Object.values(record) as T[]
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

const normalizeText = (value: string | null | undefined): string =>
  (value ?? '').replace(/\s+/g, ' ').trim()

const toProject = (
  meta: ByteTechArticleMeta,
  rank: number,
  capturedAt: Date
): TrendingProject | null => {
  const articleId = normalizeText(meta.articleId)
  const title = normalizeText(meta.title)
  const summary = normalizeText(meta.summary)
  if (!articleId || !title) {
    return null
  }

  return {
    id: randomUUID(),
    source: 'bytetech',
    title: title.slice(0, 120),
    summary: summary.slice(0, 240),
    url: normalizeText(meta.url) || `${ARTICLE_ORIGIN}/articles/${articleId}`,
    rank,
    capturedAt: capturedAt.toISOString()
  }
}

const dedupeProjects = (items: TrendingProject[]): TrendingProject[] => {
  const seen = new Set<string>()
  return items
    .filter((item) => {
      const key = item.url || item.title
      if (seen.has(key)) {
        return false
      }
      seen.add(key)
      return true
    })
    .slice(0, 10)
    .map((item, index) => ({ ...item, rank: index + 1 }))
}

const parseByteTechFeedPayload = (payload: unknown): ByteTechArticleMeta[] => {
  const normalizedPayload = unwrapSerializedPayload(payload)
  const records = normalizeArray<Record<string, unknown>>(normalizedPayload)
  const items = records
    .map((record) => {
      const articleInfo = (record.article_info as Record<string, unknown> | undefined) ?? record
      const articleId = String(articleInfo.article_id ?? '')
      const title = normalizeText(String(articleInfo.title ?? articleInfo.en_title ?? ''))
      const summary = normalizeText(
        String(
          articleInfo.generated_summary ??
            articleInfo.summary ??
            articleInfo.brief ??
            articleInfo.plain_text ??
            ''
        )
      )

      if (!articleId || !title) {
        return null
      }

      return {
        articleId,
        title,
        summary,
        url: `${ARTICLE_ORIGIN}/articles/${articleId}`
      } as ByteTechArticleMeta
    })
    .filter((item): item is ByteTechArticleMeta => item !== null)

  if (items.length > 0) {
    return items
  }

  if (typeof normalizedPayload === 'string') {
    const fallbackItems = normalizedPayload
      .split('"article_info":{')
      .slice(1)
      .map((block) => {
        const articleId = block.match(/"article_id":"(\d+)"/)?.[1] ?? ''
        const title = block.match(/"title":"([^"]+)"/)?.[1] ?? ''
        const summary =
          block.match(/"generated_summary":"([^"]*)"/)?.[1] ??
          block.match(/"summary":"([^"]*)"/)?.[1] ??
          block.match(/"brief":"([^"]*)"/)?.[1] ??
          ''

        return {
          articleId,
          title: normalizeText(title),
          summary: normalizeText(summary),
          url: `${ARTICLE_ORIGIN}/articles/${articleId}`
        }
      })
      .filter((item) => item.articleId && item.title)

    return fallbackItems
  }

  return []
}

const fetchByteTechFeedItems = async (
  browserClient: BrowserClient
): Promise<ByteTechArticleMeta[]> => {
  const payload = await browserClient.evaluate<unknown>(
    'bytetech',
    `
      async () => {
        const response = await fetch('/proxy_tech_api/v1/article/feed', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sort: 1, chanel: 1, cursor: '0', original: 0 })
        });
        return await response.json();
      }
    `
  )
  return parseByteTechFeedPayload(payload)
}

const extractByteTechDomFallback = async (
  browserClient: BrowserClient,
  capturedAt: Date
): Promise<TrendingProject[]> => {
  const cards = normalizeArray<{ href: string; title: string; summary: string }>(
    await browserClient.evaluate<unknown>(
      'bytetech',
      `
      (() => {
        const nodes = [];
        document.querySelectorAll('a[href*="/articles/"]').forEach((link) => {
          const href = link.getAttribute('href') || '';
          const title = (link.textContent || '').replace(/\\s+/g, ' ').trim();
          const container = link.closest('article,section,div');
          const summary = (container?.textContent || '').replace(/\\s+/g, ' ').trim();
          if (href && title) {
            nodes.push({ href, title, summary });
          }
        });
        return JSON.stringify(nodes.slice(0, 20));
      })()
    `
    )
  )

  return dedupeProjects(
    cards
      .map((item, index) => {
        const match = item.href.match(/\/articles\/(\d+)/)
        return toProject(
          {
            articleId: match?.[1] ?? `${index + 1}`,
            title: item.title,
            summary: item.summary,
            url: item.href.startsWith('http') ? item.href : `${ARTICLE_ORIGIN}${item.href}`
          },
          index + 1,
          capturedAt
        )
      })
      .filter((item): item is TrendingProject => item !== null)
  )
}

export const collectByteTechTrending = async (
  _fetchImpl: typeof fetch = fetch,
  capturedAt = new Date(),
  browserClient: BrowserClient = createBrowserClient()
): Promise<DailyTrendSnapshot> => {
  const bytetechUrl = getByteTechUrl()

  if (!bytetechUrl) {
    throw new Error('BYTETECH_URL is not configured')
  }

  const validation = await browserClient.validateSession('bytetech', bytetechUrl)

  if (!validation.valid) {
    throw new Error(`bytetech session invalid: ${validation.reason ?? 'unknown reason'}`)
  }

  await browserClient.clearNetworkRequests('bytetech')
  await browserClient.openPage('bytetech', bytetechUrl)
  await browserClient.waitFor('bytetech', '2500')

  const pageApiItems = dedupeProjects(
    (await fetchByteTechFeedItems(browserClient))
      .map((item, index) => toProject(item, index + 1, capturedAt))
      .filter((item): item is TrendingProject => item !== null)
  )

  if (pageApiItems.length > 0) {
    return {
      source: 'bytetech',
      date: capturedAt.toISOString().slice(0, 10),
      status: 'fresh',
      capturePath: 'network_response',
      updatedAt: capturedAt.toISOString(),
      items: pageApiItems
    }
  }

  const fallbackItems = await extractByteTechDomFallback(browserClient, capturedAt)
  if (fallbackItems.length === 0) {
    throw new Error('bytetech collectors produced no items')
  }

  return {
    source: 'bytetech',
    date: capturedAt.toISOString().slice(0, 10),
    status: 'fresh',
    capturePath: 'dom_fallback',
    updatedAt: capturedAt.toISOString(),
    items: fallbackItems
  }
}
