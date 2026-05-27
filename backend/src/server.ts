import { createServer } from 'node:http'

import { loadConfig } from './config/loadConfig.js'
import { createAggregateService } from './services/aggregateService.js'
import { getLatestSnapshot } from './services/snapshotService.js'
import { renderHomePage } from '../../frontend/src/pages/Home.js'
import { createTrendsGithubHandler } from './api/trendsGithub.js'
import { createRefreshHandler } from './api/refresh.js'
import { createStatusHandler } from './api/status.js'

export const createAppServer = () => {
  const aggregate = createAggregateService()
  const githubHandler = createTrendsGithubHandler()
  const refreshHandler = createRefreshHandler()
  const statusHandler = createStatusHandler()

  return createServer(async (req, res) => {
    if (req.method === 'GET' && req.url === '/') {
      // MCP 依赖当前页上下文，受保护来源串行刷新可避免 Twitter/ByteTech 抢占选中页。
      await aggregate.refreshSource('github').catch(() => null)
      await aggregate.refreshSource('twitter').catch(() => null)
      await aggregate.refreshSource('bytetech').catch(() => null)
      const html = renderHomePage({
        snapshots: {
          github: getLatestSnapshot('github'),
          twitter: getLatestSnapshot('twitter'),
          bytetech: getLatestSnapshot('bytetech')
        }
      })

      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
      res.end(html)
      return
    }

    if (req.method === 'GET' && req.url?.startsWith('/api/trends/github/daily')) {
      await githubHandler(req, res)
      return
    }

    if (req.method === 'POST' && req.url === '/api/refresh') {
      await refreshHandler(req, res)
      return
    }

    if (req.method === 'GET' && req.url === '/api/status') {
      await statusHandler(req, res)
      return
    }

    if (req.method === 'GET' && req.url === '/health') {
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ success: true, data: { status: 'ok' }, error: null }))
      return
    }

    res.writeHead(404)
    res.end()
  })
}

export const startAppServer = () => {
  const config = loadConfig()
  const server = createAppServer()
  server.listen(config.port)
  return server
}
