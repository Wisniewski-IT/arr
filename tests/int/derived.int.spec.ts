// @vitest-environment node
import { getPayload, Payload } from 'payload'
import config from '@/payload.config'
import { getTags } from '@/lib/blog'

import { describe, it, beforeAll, afterAll, expect } from 'vitest'

// Derived register write-then-inspect test (+wit/specs/arr/webapp T009):
// publishing a post must make its filter terms visible to published
// getTags reads — either because invalidation flushed the cached
// derivation or because no cache served stale data. (In vitest there is
// no Next incremental-cache singleton, so `unstable_cache` passes through;
// the write-to-visible behavior on a running server is verified on the
// vhost. What this test pins is correctness: the migrated read path
// returns exactly what the scan semantics dictate.)
let payload: Payload
const createdIds: number[] = []

const unique = Date.now().toString(36)

describe('Derived register — post filter terms', () => {
  beforeAll(async () => {
    const payloadConfig = await config
    payload = await getPayload({ config: payloadConfig })
  })

  afterAll(async () => {
    for (const id of createdIds) {
      await payload.delete({ collection: 'posts', id })
    }
  })

  it('getTags reflects published posts of the language tree only', async () => {
    const tag = `derived-${unique}`
    const post = await payload.create({
      collection: 'posts',
      data: {
        title: 'Derived',
        slug: `derived-${unique}`,
        path: `/blog/alisa/derived-${unique}`,
        markdownRaw: '# Derived',
        sourcePath: `blog/alisa/derived-${unique}_webtext_locked.md`,
        tags: [tag],
        publishedAt: '2026-10-01',
        _status: 'published',
      },
    })
    createdIds.push(post.id)

    const terms = await getTags('/blog', false)
    expect(terms).toContain(tag)

    // a tree the post does not belong to must not list the term
    const otherTree = await getTags('/de/blog', false)
    expect(otherTree).not.toContain(tag)
  })

  it('draft posts do not leak into published derivations', async () => {
    const draftTag = `derived-draft-${unique}`
    const post = await payload.create({
      collection: 'posts',
      data: {
        title: 'DerivedDraft',
        slug: `derived-draft-${unique}`,
        path: `/blog/alisa/derived-draft-${unique}`,
        markdownRaw: '# Draft',
        sourcePath: `blog/alisa/derived-draft-${unique}_webtext_locked.md`,
        tags: [draftTag],
        _status: 'draft',
      },
    })
    createdIds.push(post.id)

    const terms = await getTags('/blog', false)
    expect(terms).not.toContain(draftTag)
  })
})
