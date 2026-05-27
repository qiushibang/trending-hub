import { randomUUID } from 'node:crypto'

import type { DailyTrendSnapshot, TrendSource } from '../models/types.js'
import {
  defaultSnapshotRepository,
  type SnapshotRepository
} from '../repositories/snapshotRepository.js'

const defaultRepository = defaultSnapshotRepository

export const putSnapshot = (
  snapshot: DailyTrendSnapshot,
  repository: SnapshotRepository = defaultRepository
) => {
  repository.save(snapshot)
}

export const getSnapshot = (
  source: TrendSource,
  date: string,
  repository: SnapshotRepository = defaultRepository
): DailyTrendSnapshot | null => {
  return repository.findByDate(source, date)
}

export const createFallbackFrom = (
  source: TrendSource,
  lastSuccess: DailyTrendSnapshot | null,
  errorMessage?: string
): DailyTrendSnapshot => {
  const today = new Date().toISOString().slice(0, 10)
  return {
    source,
    date: today,
    status: lastSuccess ? 'fallback' : 'failed',
    capturePath: lastSuccess?.capturePath,
    updatedAt: new Date().toISOString(),
    errorMessage,
    items: lastSuccess?.items ?? []
  }
}

export const newJobId = () => randomUUID()

export const getLatestSnapshot = (
  source: TrendSource,
  repository: SnapshotRepository = defaultRepository
): DailyTrendSnapshot | null => {
  return repository.findLatest(source)
}
