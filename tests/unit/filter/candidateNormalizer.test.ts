import { describe, expect, it } from 'vitest'

import { normalizeCandidatePath } from '../../../src/core/filter/candidateSanitizer.js'

describe('candidateNormalizer', () => {
  it('normalizes numeric path segments to template token', () => {
    expect(normalizeCandidatePath('/api/post/123')).toBe('/api/post/{id}')
  })
})
