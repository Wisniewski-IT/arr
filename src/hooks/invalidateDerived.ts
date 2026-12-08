import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'

import { collectionLangsTag, dependencyGroup, invalidatePaths, invalidateTags, postFilterTermsTag } from '../lib/cache-tags'

// Write-time invalidation for the derived register (+wit/specs/arr/webapp
// T007, arr/caching T009): publish/unpublish/delete of a document
// invalidates the derivation groups that scan its collection. Draft-only
// saves do not invalidate — derived reads are published-only, draft
// reads bypass the cache entirely.
//
// `doc`/`previousDoc` carry `_status`; invalidate whenever either side
// is published — that covers publish, unpublish and edits of live docs.

type VersionedDoc = { _status?: string | null }

const touchesPublished = (doc?: VersionedDoc | null, previousDoc?: VersionedDoc | null) =>
  doc?._status === 'published' || previousDoc?._status === 'published'

export const invalidateDerivedAfterChange: (
  tags: string[],
  collection?: 'jobs' | 'pages' | 'posts',
) => CollectionAfterChangeHook =
  (tags, collection) =>
  async ({ doc, previousDoc }) => {
    if (touchesPublished(doc, previousDoc)) {
      const pathGroup = collection && typeof doc?.path === 'string'
        ? dependencyGroup(collection, doc.path)
        : []
      // previous path too when the route moved (path edit on publish)
      const previousPath = (previousDoc as { path?: unknown } | undefined)?.path
      if (collection && typeof previousPath === 'string' && previousPath !== doc.path) {
        pathGroup.push(...dependencyGroup(collection, previousPath))
      }
      await Promise.all([
        invalidateTags(tags),
        pathGroup.length ? invalidatePaths([...new Set(pathGroup)]) : Promise.resolve(),
      ])
    }
    return doc
  }

export const invalidateDerivedAfterDelete: (
  tags: string[],
  collection?: 'jobs' | 'pages' | 'posts',
) => CollectionAfterDeleteHook =
  (tags, collection) =>
  async ({ doc }) => {
    if (touchesPublished(doc)) {
      const pathGroup = collection && typeof doc?.path === 'string'
        ? dependencyGroup(collection, doc.path)
        : []
      await Promise.all([
        invalidateTags(tags),
        pathGroup.length ? invalidatePaths(pathGroup) : Promise.resolve(),
      ])
    }
    return doc
  }

export const postsDerivedTags = [collectionLangsTag('posts'), postFilterTermsTag]
export const pagesDerivedTags = [collectionLangsTag('pages')]
// jobs invalidation is forward-looking per the spec register (alternates
// derivation triggers on pages/posts/jobs writes): no jobs-derived entry
// exists yet — when the alternates migration completes (webapp T012),
// the wiring is already correct.
export const jobsDerivedTags = [collectionLangsTag('jobs')]
