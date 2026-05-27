import { describe, expect, it } from 'vitest'

import { redactObject, scanForSensitiveData } from '../../../src/observability/redaction.js'

describe('redaction', () => {
  it('redacts nested sensitive keys in objects and arrays', () => {
    const payload = {
      authorization: 'Bearer top-secret-token',
      profile: {
        cookie: 'sessionid=abc123',
        nested: [{ token: 'child-token' }, { safe: 'value' }]
      }
    }

    expect(redactObject(payload)).toEqual({
      authorization: '[REDACTED]',
      profile: {
        cookie: '[REDACTED]',
        nested: [{ token: '[REDACTED]' }, { safe: 'value' }]
      }
    })
  })

  it('scans nested payloads for unredacted sensitive data', () => {
    const findings = scanForSensitiveData({
      headers: {
        authorization: 'Bearer top-secret-token'
      },
      body: {
        note: 'sessionid=abc123'
      }
    })

    expect(findings).toEqual([
      { path: '$.headers.authorization', rule: 'key' },
      { path: '$.body.note', rule: 'pattern' }
    ])
  })

  it('ignores already redacted placeholders', () => {
    const findings = scanForSensitiveData({
      headers: {
        authorization: '[REDACTED]'
      },
      cookie: '[REDACTED]'
    })

    expect(findings).toEqual([])
  })
})
