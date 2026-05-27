import { describe, expect, it } from 'vitest'

import { runPluginPipeline } from '../../../src/plugins/pipeline.js'

describe('multiSitePipeline', () => {
  it('runs pipeline for github twitter bytetech plugins', async () => {
    const result = await runPluginPipeline(['github', 'twitter', 'bytetech'])
    expect(result.completed).toEqual(['github', 'twitter', 'bytetech'])
  })
})
