export const normalizeCandidatePath = (path: string): string => {
  const segments = path.split('/').filter(Boolean)
  const normalized = segments.map((segment) => {
    if (/^\d+$/.test(segment)) {
      return '{id}'
    }
    return segment
  })
  return `/${normalized.join('/')}`
}

export const deduplicatePaths = (paths: string[]): string[] => {
  return Array.from(new Set(paths))
}
