type SemanticCandidate = {
  path: string
  method: string
  status: number
}

const BUSINESS_HINTS = ['/api/', '/graphql', '/v1/', '/v2/']

export const scoreCandidate = (candidate: SemanticCandidate): number => {
  const pathScore = BUSINESS_HINTS.some((hint) => candidate.path.includes(hint)) ? 0.6 : 0.2
  const statusScore = candidate.status >= 200 && candidate.status < 400 ? 0.3 : 0.0
  const methodScore = ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'].includes(candidate.method)
    ? 0.1
    : 0.0
  return Math.min(1, pathScore + statusScore + methodScore)
}

export const selectHighValueCandidates = <T extends SemanticCandidate>(
  candidates: T[],
  threshold = 0.6
): T[] => {
  return candidates.filter((candidate) => scoreCandidate(candidate) >= threshold)
}
