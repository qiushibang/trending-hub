import { describe, expect, it } from 'vitest'

import {
  DEFAULT_THRESHOLDS,
  evaluateThresholds
} from '../../../src/core/metrics/thresholdEvaluator.js'

describe('threshold evaluator', () => {
  it('passes when capture duration and replay success rate are within thresholds', () => {
    const result = evaluateThresholds({
      captureDurationMs: DEFAULT_THRESHOLDS.maxCaptureDurationMs - 1,
      replaySuccessRate: DEFAULT_THRESHOLDS.minReplaySuccessRate
    })

    expect(result.passed).toBe(true)
    expect(result.alerts).toEqual([])
  })

  it('returns alerts when metrics violate thresholds', () => {
    const result = evaluateThresholds({
      captureDurationMs: DEFAULT_THRESHOLDS.maxCaptureDurationMs + 1,
      replaySuccessRate: 0.72
    })

    expect(result.passed).toBe(false)
    expect(result.alerts).toEqual([
      {
        metric: 'captureDurationMs',
        threshold: DEFAULT_THRESHOLDS.maxCaptureDurationMs,
        actual: DEFAULT_THRESHOLDS.maxCaptureDurationMs + 1,
        message: 'captureDurationMs exceeded maximum threshold'
      },
      {
        metric: 'replaySuccessRate',
        threshold: DEFAULT_THRESHOLDS.minReplaySuccessRate,
        actual: 0.72,
        message: 'replaySuccessRate fell below minimum threshold'
      }
    ])
  })
})
