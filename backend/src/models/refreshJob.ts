import type { TrendSource } from './types.js'

export type RefreshJobResult = {
  source: TrendSource
  status: 'fresh' | 'fallback' | 'failed'
  message?: string
}

export type RefreshJob = {
  id: string
  trigger: 'cron' | 'manual'
  startedAt: string
  endedAt?: string
  results: RefreshJobResult[]
}
