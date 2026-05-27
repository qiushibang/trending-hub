import { describe, expect, it } from 'vitest'

import { runCaptureFlow } from '../../../src/core/capture/networkCaptureService.js'

describe('runCaptureFlow', () => {
  it('returns candidate list for captured requests', async () => {
    const result = await runCaptureFlow({
      targetUrl: 'https://example.com',
      requests: [
        { method: 'GET', path: '/api/items', status: 200 },
        { method: 'GET', path: '/assets/app.js', status: 200 }
      ]
    })

    expect(result.candidates.length).toBe(1)
    expect(result.candidates[0]?.pathTemplate).toBe('/api/items')
  })
})
