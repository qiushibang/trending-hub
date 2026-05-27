import { randomUUID } from 'node:crypto'

import type { DailyTrendSnapshot, TrendingProject } from '../models/types.js'
import { fetchWithTimeout } from './fetchWithTimeout.js'

const TRENDING_URL = 'https://github.com/trending'

const normalizeText = (value: string): string => value.replace(/\s+/g, ' ').trim()

const stripTags = (value: string): string =>
  normalizeText(value.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&'))

export const parseGitHubTrending = (html: string, capturedAt = new Date()): TrendingProject[] => {
  const matches = [...html.matchAll(/<article[\s\S]*?<\/article>/g)]
  const projects: Array<TrendingProject | null> = matches.map((match, index) => {
    const block = match[0]
    const linkMatch = block.match(/<h2[\s\S]*?<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i)
    if (!linkMatch) {
      return null
    }

    const title = stripTags(linkMatch[2]).replace(/\s*\/\s*/g, ' / ')
    const summaryMatch = block.match(/<p[^>]*>([\s\S]*?)<\/p>/i)
    const summary = summaryMatch ? stripTags(summaryMatch[1]) : ''
    const href = linkMatch[1]
    const url = href.startsWith('http') ? href : `https://github.com${href}`

    return {
      id: randomUUID(),
      source: 'github',
      title,
      summary,
      url,
      rank: index + 1,
      capturedAt: capturedAt.toISOString()
    }
  })

  return projects.filter((item): item is TrendingProject => item !== null).slice(0, 10)
}

export const collectGitHubTrending = async (
  fetchImpl: typeof fetch = fetch,
  capturedAt = new Date()
): Promise<DailyTrendSnapshot> => {
  const response = await fetchWithTimeout(
    TRENDING_URL,
    {
      headers: {
        'user-agent': 'daily-trend-site-bot'
      }
    },
    fetchImpl
  )

  if (!response.ok) {
    throw new Error(`GitHub trending request failed: ${response.status}`)
  }

  const html = await response.text()

  return {
    source: 'github',
    date: capturedAt.toISOString().slice(0, 10),
    status: 'fresh',
    updatedAt: capturedAt.toISOString(),
    items: parseGitHubTrending(html, capturedAt)
  }
}
