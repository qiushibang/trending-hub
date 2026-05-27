import { replayCandidate } from '../../replay/replayExecutor.js'
import { ok } from '../responseEnvelope.js'

type ReplayPayload = {
  candidateId: string
  requestUrl: string
  expiresAt: string
  revoked?: boolean
}

export const replayCandidateRoute = async (payload: ReplayPayload) => {
  const result = await replayCandidate(payload)
  return ok(result)
}
