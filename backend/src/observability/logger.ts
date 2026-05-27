import pino from 'pino'

import { redactRecord } from './redaction.js'

export const logger = pino({
  level: process.env.LOG_LEVEL ?? 'info',
  base: null,
  timestamp: pino.stdTimeFunctions.isoTime,
  formatters: {
    level: (label) => ({ level: label.toUpperCase() })
  }
})

export const logError = (msg: string, extra?: Record<string, unknown>) => {
  logger.error(extra ? redactRecord(extra) : {}, msg)
}

export const logInfo = (msg: string, extra?: Record<string, unknown>) => {
  logger.info(extra ? redactRecord(extra) : {}, msg)
}
