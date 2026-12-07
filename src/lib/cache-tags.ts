import { revalidateTag } from 'next/cache'

// Cache-tag namespace — Next.js cache tags are arr's surrogate-key
// mechanism (+wit/specs/arr/caching A-FR-001). Tags are grouped per
// derivation domain: a write to the source collection invalidates the
// whole group; revalidation is lazy per Next 16 semantics (the next
// request recomputes), so over-invalidating costs one bounded recompute,
// never a render storm.
//
// `derived:*` tags cover the write-time-derived register entries
// (+wit/specs/arr/webapp WEBAPP-FR-004): request paths read the cached
// derivation instead of scanning source collections.
export const collectionLangsTag = (collection: 'pages' | 'posts') =>
  `derived:collection-langs:${collection}`

export const postFilterTermsTag = 'derived:post-filter-terms'

// Invalidation failure must not be silent (arr/caching A-FR-004): a
// failed revalidation is logged at warning level and the affected
// entries fall back to TTL/lazy expiry rather than breaking the write.
// Exception: outside the Next server (vitest, seed/push scripts) there is
// no incremental cache at all — invalidation is a semantic no-op there,
// not a failure, so the missing-cache invariant is swallowed quietly.
const isMissingCache = (error: unknown) =>
  error instanceof Error && error.message.includes('incrementalCache missing')

export function invalidateTags(tags: string[]): void {
  for (const tag of tags) {
    try {
      revalidateTag(tag, 'max')
    } catch (error) {
      if (!isMissingCache(error)) {
        console.warn(`[cache] revalidateTag failed for "${tag}"`, error)
      }
    }
  }
}
