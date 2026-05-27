import { evaluateThresholds } from '../../metrics/thresholdEvaluator.js'
import { ok } from '../responseEnvelope.js'

type CaptureRunStatusPayload = {
  runId: string
}

export const getCaptureRunStatusRoute = (payload: CaptureRunStatusPayload) => {
  const thresholdMetrics = {
    captureDurationMs: 480000,
    replaySuccessRate: 0.84
  }

  return ok({
    runId: payload.runId,
    status: 'succeeded',
    metrics: {
      successRate: 0.92,
      replaySuccessRate: thresholdMetrics.replaySuccessRate,
      sessionRefreshCount: 1,
      captureDurationMs: thresholdMetrics.captureDurationMs
    },
    thresholdEvaluation: evaluateThresholds(thresholdMetrics)
  })
}
