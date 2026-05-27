import { collectGitHubTrending } from '../collectors/githubCollector.js'
import { collectTwitterTrending } from '../collectors/twitterCollector.js'
import { collectByteTechTrending } from '../collectors/bytetechCollector.js'
import type { RefreshJob, RefreshJobResult } from '../models/refreshJob.js'
import type { DailyTrendSnapshot, TrendSource } from '../models/types.js'
import {
  defaultSnapshotRepository,
  type SnapshotRepository
} from '../repositories/snapshotRepository.js'
import {
  defaultRefreshJobRepository,
  type RefreshJobRepository
} from '../repositories/refreshJobRepository.js'
import { createFallbackFrom, getLatestSnapshot, putSnapshot } from './snapshotService.js'

type SupportedCollector = (
  fetchImpl?: typeof fetch,
  capturedAt?: Date
) => Promise<DailyTrendSnapshot>

const collectorMap: Record<TrendSource, SupportedCollector | null> = {
  github: collectGitHubTrending,
  twitter: collectTwitterTrending,
  bytetech: collectByteTechTrending
}

export type AggregateService = {
  refreshSource: (source: TrendSource, fetchImpl?: typeof fetch) => Promise<DailyTrendSnapshot>
  refreshMany: (
    sources: TrendSource[],
    trigger: 'cron' | 'manual',
    fetchImpl?: typeof fetch
  ) => Promise<RefreshJob>
  getStatus: () => Array<{
    source: TrendSource
    lastStatus: DailyTrendSnapshot['status'] | 'unknown'
    lastUpdatedAt: string | null
    message: string | null
    itemCount: number
  }>
}

export const createAggregateService = (
  snapshotRepository: SnapshotRepository = defaultSnapshotRepository,
  refreshJobRepository: RefreshJobRepository = defaultRefreshJobRepository,
  collectorOverrides: Partial<Record<TrendSource, SupportedCollector | null>> = {}
): AggregateService => {
  const resolvedCollectors: Record<TrendSource, SupportedCollector | null> = {
    ...collectorMap,
    ...collectorOverrides
  }

  const refreshSourceLocal = async (
    source: TrendSource,
    fetchImpl: typeof fetch = fetch
  ): Promise<DailyTrendSnapshot> => {
    const collector = resolvedCollectors[source]

    if (!collector) {
      const fallback = createFallbackFrom(
        source,
        getLatestSnapshot(source, snapshotRepository),
        `${source} collector not implemented`
      )
      putSnapshot(fallback, snapshotRepository)
      return fallback
    }

    try {
      const snapshot = await collector(fetchImpl, new Date())
      putSnapshot(snapshot, snapshotRepository)
      return snapshot
    } catch (error) {
      const message = error instanceof Error ? error.message : 'unknown collection error'
      const fallback = createFallbackFrom(
        source,
        getLatestSnapshot(source, snapshotRepository),
        message
      )
      putSnapshot(fallback, snapshotRepository)
      return fallback
    }
  }

  return {
    refreshSource: async (source, fetchImpl = fetch) => refreshSourceLocal(source, fetchImpl),
    refreshMany: async (sources, trigger, fetchImpl = fetch) => {
      const startedAt = new Date().toISOString()
      const results: RefreshJobResult[] = []

      for (const source of sources) {
        const snapshot = await refreshSourceLocal(source, fetchImpl)
        if (!snapshot) {
          continue
        }

        results.push({
          source,
          status: snapshot.status,
          message: snapshot.errorMessage
        })
      }

      const job: RefreshJob = {
        id: new Date().toISOString(),
        trigger,
        startedAt,
        endedAt: new Date().toISOString(),
        results
      }

      refreshJobRepository.save(job)
      return job
    },
    getStatus: () => {
      return (['github', 'twitter', 'bytetech'] as TrendSource[]).map((source) => {
        const latest = getLatestSnapshot(source, snapshotRepository)
        return {
          source,
          lastStatus: latest?.status ?? 'unknown',
          lastUpdatedAt: latest?.updatedAt ?? null,
          message: latest?.errorMessage ?? null,
          itemCount: latest?.items.length ?? 0
        }
      })
    }
  }
}
