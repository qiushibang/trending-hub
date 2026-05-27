import { describe, expect, it } from 'vitest'

import { filterStaticPaths } from '../../../src/core/filter/pathRuleFilter.js'

describe('pathRuleFilter', () => {
  it('filters static assets', () => {
    const result = filterStaticPaths(['/api/feed', '/assets/app.js', '/img/logo.png'])
    expect(result).toEqual(['/api/feed'])
  })
})
