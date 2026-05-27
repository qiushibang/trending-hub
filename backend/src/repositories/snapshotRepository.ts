import type { DailyTrendSnapshot, TrendSource } from '../models/types.js'

export interface SnapshotRepository {
  save(snapshot: DailyTrendSnapshot): void
  findByDate(source: TrendSource, date: string): DailyTrendSnapshot | null
  findLatest(source: TrendSource): DailyTrendSnapshot | null
}

export class InMemorySnapshotRepository implements SnapshotRepository {
  private readonly store = new Map<string, DailyTrendSnapshot>()

  save(snapshot: DailyTrendSnapshot): void {
    this.store.set(`${snapshot.source}:${snapshot.date}`, snapshot)
  }

  findByDate(source: TrendSource, date: string): DailyTrendSnapshot | null {
    return this.store.get(`${source}:${date}`) ?? null
  }

  findLatest(source: TrendSource): DailyTrendSnapshot | null {
    const matches = [...this.store.values()].filter((item) => item.source === source)
    matches.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    return matches[0] ?? null
  }
}

export const defaultSnapshotRepository = new InMemorySnapshotRepository()
