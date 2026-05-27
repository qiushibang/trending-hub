export type Repository<T extends { id: string }> = {
  getById: (id: string) => T | null
  upsert: (entity: T) => void
}

export class InMemoryRepository<T extends { id: string }> implements Repository<T> {
  private readonly store = new Map<string, T>()

  public getById(id: string): T | null {
    return this.store.get(id) ?? null
  }

  public upsert(entity: T): void {
    this.store.set(entity.id, entity)
  }
}
