export type ReplayScoreInput = {
  method: string
  pathTemplate: string
  replayed: boolean
  status: 'valid' | 'expired' | 'revoked'
}

export const scoreCandidate = (input: ReplayScoreInput): number => {
  const pathScore = input.pathTemplate.includes('/api/') ? 0.5 : 0.2
  const replayScore = input.replayed ? 0.3 : 0
  const statusScore = input.status === 'valid' ? 0.2 : 0
  return Math.min(1, pathScore + replayScore + statusScore)
}
