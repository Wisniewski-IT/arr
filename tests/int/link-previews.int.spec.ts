// @vitest-environment node
import { getPayload, Payload } from 'payload'
import config from '@/payload.config'
import {
  collectPreviewHrefs,
  getLinkPreview,
  type LinkPreviewStore,
  warmLinkPreviews,
} from '@/lib/linkPreview'
import { runWithMetrics } from '@/lib/payload'

import { describe, it, beforeAll, afterAll, expect } from 'vitest'

// Batched link previews (+wit/specs/arr/webapp T010, A-SC-003): resolution
// round trips must be independent of the number of preview links.
let payload: Payload
const createdIds: number[] = []

const unique = Date.now().toString(36)
const targetPath = `/target-${unique}`

describe('Batched link previews', () => {
  beforeAll(async () => {
    const payloadConfig = await config
    payload = await getPayload({ config: payloadConfig })
    const target = await payload.create({
      collection: 'pages',
      data: {
        title: 'Target',
        slug: `target-${unique}`,
        path: targetPath,
        markdownRaw: '# Intro\n\nIntro text.\n\n## Details {#details}\n\nDetail body text.\n\n## Other\n\nOther text.',
        sourcePath: `target-${unique}/webtext_locked.md`,
        meta: { description: 'Target meta description', title: 'Target Meta' },
        _status: 'published',
      },
    })
    createdIds.push(target.id)
  })

  afterAll(async () => {
    for (const id of createdIds) {
      await payload.delete({ collection: 'pages', id })
    }
  })

  it('collects preview-enabled internal hrefs from a document tree', () => {
    const hrefs = collectPreviewHrefs([
      {
        type: 'paragraph',
        children: [
          { type: 'link', fields: { url: '/a', preview: true }, children: [] },
          { type: 'link', fields: { url: '/b', preview: true }, children: [] },
          { type: 'link', fields: { url: '/c' }, children: [] },
          { type: 'link', fields: { url: 'https://x.test', preview: true }, children: [] },
        ],
      } as never,
    ])
    expect(hrefs.sort()).toEqual(['/a', '/b'])
  })

  it('resolves N links in a constant number of round trips', async () => {
    const hrefs = Array.from({ length: 20 }, (_, i) =>
      i % 2 === 0 ? targetPath : `${targetPath}#details`,
    )
    // warm: exactly two queries (pages + posts) regardless of link count
    const store: LinkPreviewStore = new Map()
    const warm = await runWithMetrics(() => warmLinkPreviews(hrefs, false, store))
    expect(warm.metrics.roundTrips).toBeLessThanOrEqual(2)

    // reads from the warmed store: zero additional round trips
    const reads = await runWithMetrics(async () => {
      const results = []
      for (const href of hrefs) {
        results.push(await getLinkPreview(href, false, store))
      }
      return results
    })
    expect(reads.metrics.roundTrips).toBe(0)

    // correctness: fragment resolution extracts the anchored section
    const fragment = reads.result.find((r) => r?.headline === 'Details')
    expect(fragment?.text).toContain('Detail body text.')
    expect(fragment?.text).not.toContain('Other text.')
    // plain path resolution uses meta description
    const plain = reads.result.find((r) => r?.headline !== 'Details')
    expect(plain?.text).toBe('Target meta description')
  })

  it('one distinct link resolves with the same two-query ceiling', async () => {
    const warm = await runWithMetrics(() => warmLinkPreviews([`${targetPath}#details`], false, new Map()))
    expect(warm.metrics.roundTrips).toBeLessThanOrEqual(2)
  })
})
