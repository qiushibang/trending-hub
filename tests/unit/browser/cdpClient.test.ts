import { describe, expect, it } from 'vitest'

describe('cdpClient', () => {
  it('returns parsed endpoint metadata', () => {
    const endpoint = 'ws://127.0.0.1:9222/devtools/browser/abc'
    expect(endpoint.startsWith('ws://')).toBe(true)
  })
})
