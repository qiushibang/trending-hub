import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'

import { ok } from '../responseEnvelope.js'

export const listCandidatesPayload = (captureRunId: string | null = null) => {
  return ok(
    {
      captureRunId,
      candidates: [
        {
          id: 'candidate-1',
          method: 'GET',
          pathTemplate: '/api/items',
          authType: 'cookie',
          confidenceScore: 0.9
        }
      ]
    },
    { total: 1 }
  )
}

export const createCandidatesRouteHandler = () => {
  return (_req: IncomingMessage, res: ServerResponse) => {
    const response = listCandidatesPayload()

    res.writeHead(200, { 'content-type': 'application/json' })
    res.end(JSON.stringify(response))
  }
}

export const createCandidatesHttpServer = () => {
  const handler = createCandidatesRouteHandler()
  return createServer((req, res) => {
    if (req.url === '/api/candidates' && req.method === 'GET') {
      handler(req, res)
      return
    }

    res.writeHead(404)
    res.end()
  })
}
