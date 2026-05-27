import { describe, expect, it } from 'vitest'

import { exportCatalog } from '../../../src/core/output/catalogExporter.js'

describe('catalogExporter', () => {
  it('exports json and markdown report payload', () => {
    const result = exportCatalog([
      { method: 'GET', pathTemplate: '/api/items', score: 0.9, site: 'example' }
    ])

    expect(result.json[0]?.pathTemplate).toBe('/api/items')
    expect(result.report.includes('/api/items')).toBe(true)
  })
})
