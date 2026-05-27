import { randomUUID } from 'node:crypto'

import pino from 'pino'

const baseLogger = pino({
  level: process.env.LOG_LEVEL ?? 'info',
  base: null,
  timestamp: pino.stdTimeFunctions.isoTime,
  formatters: {
    level: (label) => ({ level: label.toUpperCase() })
  }
})

export type LogMetadata = Readonly<Record<string, unknown>>

export type TraceContext = Readonly<{
  traceId: string
  scope: string
}> &
  LogMetadata

export const createTraceId = (): string => randomUUID()

export const createTraceContext = (scope: string, metadata: LogMetadata = {}): TraceContext => {
  return {
    traceId: createTraceId(),
    scope,
    ...metadata
  }
}

export const logger = baseLogger
