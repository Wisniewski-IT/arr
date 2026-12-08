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
export const collectionLangsTag = (collection: 'pages' | 'posts' | 'jobs') =>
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

// `next/cache` must be lazy-loaded: statically importing it pulls Next
// server internals into any bundling/runtime context that merely loads
// the Payload config (the migration bundle — esbuild-inlined CJS breaks
// outside the Next runtime). In the Next server the import resolves
// natively; in migration/script contexts it either loads harmlessly or
// rejects — both land in the graceful path below. The import is marked
// external in the migration bundle (Dockerfile) so it stays a runtime
// resolution.
type NextCache = typeof import('next/cache')
let nextCache: NextCache | null | undefined

async function loadNextCache(): Promise<NextCache | null> {
  if (nextCache === undefined) {
    try {
      nextCache = await import('next/cache')
    } catch {
      nextCache = null
    }
  }
  return nextCache
}

// Route-level invalidation (arr/caching T009): publish/unpublish/delete
// invalidates the document's own route plus its dependency group — index
// listings, feeds and the sitemap. Same lazy-import constraint and
// failure semantics as invalidateTags: outside the server it is a
// semantic no-op, genuine failures warn without breaking the write.
export async function invalidatePaths(paths: string[]): Promise<void> {
  const cache = await loadNextCache()
  if (!cache) {
    return
  }
  for (const path of paths) {
    try {
      // revalidatePath marks the entry stale; regeneration is lazy on the
      // next visit — write cost stays constant regardless of group size.
      cache.revalidatePath(path)
    } catch (error) {
      if (!isMissingCache(error)) {
        console.warn(`[cache] revalidatePath failed for "${path}"`, error)
      }
    }
  }
}

// The invalidation dependency group for a document path: the document
// route itself, the index listings that can reference it, the feeds and
// the sitemap. Lang-tree posts invalidate only their own tree's index.
export function dependencyGroup(collection: 'jobs' | 'pages' | 'posts', docPath: string): string[] {
  const group = [docPath]
  if (collection === 'posts') {
    const blogIndex = docPath.match(/^\/((?:[a-z]{2}\/)?blog)\//)?.[1]
    group.push(`/${blogIndex ?? 'blog'}`, '/rss.xml', '/atom.xml', '/index.xml', '/feed')
  }
  if (collection === 'jobs') {
    group.push('/karriere')
  }
  group.push('/sitemap.xml')
  return [...new Set(group)]
}

export async function invalidateTags(tags: string[]): Promise<void> {
  const cache = await loadNextCache()
  if (!cache) {
    return
  }
  for (const tag of tags) {
    try {
      // { expire: 0 } — blocking revalidate, not the 'max' profile: 'max'
      // serves STALE content on the read after publish while revalidating
      // in the background (one-year window per the Next 16 docs), which
      // breaks write-then-inspect freshness for derived data. Derived
      // recomputation is a single bounded scan, so correctness costs
      // nothing. Route-level invalidation (caching T008/T009) may pick a
      // different profile per group when it lands.
      cache.revalidateTag(tag, { expire: 0 })
    } catch (error) {
      if (!isMissingCache(error)) {
        console.warn(`[cache] revalidateTag failed for "${tag}"`, error)
      }
    }
  }
}
