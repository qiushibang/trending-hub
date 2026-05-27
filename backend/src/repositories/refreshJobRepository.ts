import type { RefreshJob } from '../models/refreshJob.js'

export interface RefreshJobRepository {
  save(job: RefreshJob): void
  list(): RefreshJob[]
}

export class InMemoryRefreshJobRepository implements RefreshJobRepository {
  private readonly jobs: RefreshJob[] = []

  save(job: RefreshJob): void {
    const index = this.jobs.findIndex((item) => item.id === job.id)
    if (index >= 0) {
      this.jobs[index] = job
      return
    }

    this.jobs.push(job)
  }

  list(): RefreshJob[] {
    return [...this.jobs]
  }
}

export const defaultRefreshJobRepository = new InMemoryRefreshJobRepository()
