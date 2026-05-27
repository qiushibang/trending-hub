import type { IncomingMessage, ServerResponse } from 'node:http'

import type { TrendSource } from '../models/types.js'
import { createAggregateService } from '../services/aggregateService.js'
import { ok } from './responseEnvelope.js'

const readBody = async (req: IncomingMessage): Promise<string> => {
  const chunks: Buffer[] = []
  for await (const chunk of req) {
    chunks.push(Buffer.from(chunk))
  }
  return Buffer.concat(chunks).toString('utf8')
}

export const createRefreshHandler = () => {
  const aggregate = createAggregateService()

  return async (req: IncomingMessage, res: ServerResponse) => {
    const raw = await readBody(req)
    const payload = raw ? (JSON.parse(raw) as { source?: TrendSource }) : {}
    const sources = payload.source ? [payload.source] : (['github', 'twitter', 'bytetech'] as TrendSource[])
    const job = await aggregate.refreshMany(sources, 'manual')

    res.writeHead(202, { 'content-type': 'application/json' })
    res.end(JSON.stringify(ok({ jobId: job.id, trigger: job.trigger })))
  }
}
