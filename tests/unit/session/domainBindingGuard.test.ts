import { describe, expect, it } from 'vitest'

import { injectDomainBoundCookie } from '../../../src/core/session/domainBoundCookieInjector.js'

describe('domainBindingGuard', () => {
  it('throws when request domain mismatches allowed domain', () => {
    expect(() =>
      injectDomainBoundCookie('https://a.example.com/api', 'session=1', 'https://b.example.com')
    ).toThrowError('Domain mismatch')
  })
})
