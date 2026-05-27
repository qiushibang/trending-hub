import type { IncomingMessage, ServerResponse } from 'node:http'

import { createAggregateService } from '../services/aggregateService.js'
import { ok } from './responseEnvelope.js'

export const createStatusHandler = () => {
  const aggregate = createAggregateService()
  return async (_req: IncomingMessage, res: ServerResponse) => {
    const data = aggregate.getStatus()
    res.writeHead(200, { 'content-type': 'application/json' })
    res.end(JSON.stringify(ok({ sources: data })))
  }
}
