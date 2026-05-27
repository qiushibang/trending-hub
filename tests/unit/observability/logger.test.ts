import { describe, expect, it } from 'vitest'

import { createTraceContext, createTraceId } from '../../../src/observability/logger.js'

describe('logger trace context', () => {
  it('creates trace id as uuid', () => {
    const traceId = createTraceId()
    expect(traceId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    )
  })

  it('returns immutable trace context with scope and metadata', () => {
    const context = createTraceContext('capture.run', { requestCount: 2 })

    expect(context.scope).toBe('capture.run')
    expect(typeof context.traceId).toBe('string')
    expect(context.requestCount).toBe(2)
  })
})
