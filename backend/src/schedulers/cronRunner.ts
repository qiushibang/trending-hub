import { setTimeout as sleep } from 'node:timers/promises'

import { logInfo } from '../observability/logger.js'
import { createAggregateService } from '../services/aggregateService.js'

export type CronRunner = {
  start: () => Promise<void>
  stop: () => Promise<void>
}

// Minimal stub runner; real scheduling to be implemented later.
export const createCronRunner = (): CronRunner => {
  let running = false
  const aggregate = createAggregateService()

  const loop = async () => {
    const job = await aggregate.refreshMany(['github'], 'cron')
    logInfo('cron tick (stub) - refresh job accepted', { jobId: job.id })
    // sleep simulate tick
    await sleep(10)
  }

  return {
    start: async () => {
      if (running) return
      running = true
      await loop()
    },
    stop: async () => {
      running = false
    }
  }
}
