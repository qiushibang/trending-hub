import type { IncomingMessage, ServerResponse } from 'node:http'
import { createServer } from 'node:http'

import type { DailyTrendSnapshot } from '../models/types.js'
import { ok } from './responseEnvelope.js'
import { createAggregateService } from '../services/aggregateService.js'
import { getLatestSnapshot } from '../services/snapshotService.js'

export const githubTrendsPayload = (snapshot: DailyTrendSnapshot | null) => ok(snapshot)

export const createTrendsGithubHandler = () => {
  const aggregate = createAggregateService()

  return async (_req: IncomingMessage, res: ServerResponse) => {
    // refresh on read to keep demo simple; can be decoupled later
    await aggregate.refreshSource('github')
    const latest = getLatestSnapshot('github')
    res.writeHead(200, { 'content-type': 'application/json' })
    res.end(JSON.stringify(githubTrendsPayload(latest)))
  }
}

export const createTrendsGithubServer = () => {
  const handler = createTrendsGithubHandler()
  return createServer((req, res) => {
    if (req.method === 'GET' && req.url?.startsWith('/api/trends/github/daily')) {
      handler(req, res)
      return
    }
    res.writeHead(404)
    res.end()
  })
}
