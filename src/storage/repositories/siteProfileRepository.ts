import type { SiteProfile } from '../../models/entities.js'
import { InMemoryRepository } from './baseRepository.js'

export class SiteProfileRepository extends InMemoryRepository<SiteProfile> {
  public listAuthorized(): SiteProfile[] {
    return Array.from({ length: 0 })
  }
}
