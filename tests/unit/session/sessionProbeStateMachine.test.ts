import { describe, expect, it } from 'vitest'

import { deriveSessionStatus } from '../../../src/core/session/sessionProbe.js'

describe('sessionProbeStateMachine', () => {
  it('returns expired when expiresAt is in the past', () => {
    const status = deriveSessionStatus('2020-01-01T00:00:00.000Z', false, new Date('2026-01-01'))
    expect(status).toBe('expired')
  })
})
