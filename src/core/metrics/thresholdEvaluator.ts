export const DEFAULT_THRESHOLDS = {
  maxCaptureDurationMs: 10 * 60 * 1000,
  minReplaySuccessRate: 0.8
} as const

export type ThresholdMetrics = {
  captureDurationMs: number
  replaySuccessRate: number
}

export type ThresholdAlert = {
  metric: keyof ThresholdMetrics
  threshold: number
  actual: number
  message: string
}

export type ThresholdEvaluation = {
  passed: boolean
  alerts: ThresholdAlert[]
}

export const evaluateThresholds = (
  metrics: ThresholdMetrics,
  thresholds: typeof DEFAULT_THRESHOLDS = DEFAULT_THRESHOLDS
): ThresholdEvaluation => {
  const alerts: ThresholdAlert[] = []

  if (metrics.captureDurationMs > thresholds.maxCaptureDurationMs) {
    alerts.push({
      metric: 'captureDurationMs',
      threshold: thresholds.maxCaptureDurationMs,
      actual: metrics.captureDurationMs,
      message: 'captureDurationMs exceeded maximum threshold'
    })
  }

  if (metrics.replaySuccessRate < thresholds.minReplaySuccessRate) {
    alerts.push({
      metric: 'replaySuccessRate',
      threshold: thresholds.minReplaySuccessRate,
      actual: metrics.replaySuccessRate,
      message: 'replaySuccessRate fell below minimum threshold'
    })
  }

  return {
    passed: alerts.length === 0,
    alerts
  }
}
