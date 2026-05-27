import { describe, expect, it } from 'vitest'

import { getCaptureRunStatusRoute } from '../../src/core/http/routes/captureRuns.js'

describe('capture runs contract', () => {
  it('returns response envelope with threshold evaluation', () => {
    const result = getCaptureRunStatusRoute({ runId: 'run-1' })

    expect(result.success).toBe(true)
    expect(result.data).toEqual({
      runId: 'run-1',
      status: 'succeeded',
      metrics: {
        successRate: 0.92,
        replaySuccessRate: 0.84,
        sessionRefreshCount: 1,
        captureDurationMs: 480000
      },
      thresholdEvaluation: {
        passed: true,
        alerts: []
      }
    })
  })
})
