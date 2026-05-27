import { createTraceContext, logger } from '../../observability/logger.js'
import { deriveSessionStatus } from '../session/sessionProbe.js'

export type ReplayInput = {
  candidateId: string
  requestUrl: string
  expiresAt: string
  revoked?: boolean
}

export type ReplayResult = {
  candidateId: string
  replayed: boolean
  status: 'valid' | 'expired' | 'revoked'
}

export const replayCandidate = async (input: ReplayInput): Promise<ReplayResult> => {
  const trace = createTraceContext('replay.replayCandidate', {
    candidateId: input.candidateId,
    requestUrl: input.requestUrl
  })

  logger.info({ ...trace, event: 'replay_started' })

  const status = deriveSessionStatus(input.expiresAt, Boolean(input.revoked))
  const result = {
    candidateId: input.candidateId,
    replayed: status === 'valid',
    status
  }

  logger.info({
    ...trace,
    event: 'replay_completed',
    replayed: result.replayed,
    status: result.status
  })

  return result
}
