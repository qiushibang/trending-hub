import { describe, expect, it } from 'vitest'

import { parseGitHubTrending } from '../../../src/collectors/githubCollector.js'

const sampleHtml = `
  <article class="Box-row">
    <h2 class="h3 lh-condensed">
      <a href="/vercel/next.js">
        vercel / next.js
      </a>
    </h2>
    <p class="col-9 color-fg-muted my-1 pr-4">
      The React Framework for the Web
    </p>
  </article>
  <article class="Box-row">
    <h2 class="h3 lh-condensed">
      <a href="/microsoft/typescript">
        microsoft / typescript
      </a>
    </h2>
    <p class="col-9 color-fg-muted my-1 pr-4">
      TypeScript is a language for application-scale JavaScript
    </p>
  </article>
`

describe('githubCollector', () => {
  it('parses github trending html into ranked projects', () => {
    const capturedAt = new Date('2026-04-10T12:00:00.000Z')

    const result = parseGitHubTrending(sampleHtml, capturedAt)

    expect(result).toHaveLength(2)
    expect(result[0]).toMatchObject({
      source: 'github',
      title: 'vercel / next.js',
      summary: 'The React Framework for the Web',
      url: 'https://github.com/vercel/next.js',
      rank: 1,
      capturedAt: capturedAt.toISOString()
    })
    expect(result[1]).toMatchObject({
      title: 'microsoft / typescript',
      rank: 2
    })
  })
})
