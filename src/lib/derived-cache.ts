import { unstable_cache } from 'next/cache'

// Framework-cache wrapper for derived register entries
// (+wit/specs/arr/webapp T007). `unstable_cache` requires the Next
// server's incremental-cache singleton, which exists only inside the
// running server — in vitest, seed/push scripts and migration contexts it
// throws `Invariant: incrementalCache missing`. arr's data helpers are
// shared by all of these, so the wrapper falls back to direct execution
// outside the server: same results, just uncached — exactly the
// pre-migration behavior. Availability is detected once per process.
let cacheAvailable: boolean | undefined

const isMissingCache = (error: unknown) =>
  error instanceof Error && error.message.includes('incrementalCache missing')

export async function cachedDerivation<T>(
  keyParts: string[],
  tags: string[],
  fn: () => Promise<T>,
): Promise<T> {
  if (cacheAvailable === false) {
    return fn()
  }
  try {
    // revalidate: TTL fallback per arr/caching A-FR-004 — if tag
    // invalidation ever misses (direct-DB write, script-process write,
    // failed revalidation), entries still expire within the spec's 24 h
    // framework backstop instead of serving stale data forever.
    const result = await unstable_cache(fn, keyParts, { tags, revalidate: 86400 })()
    cacheAvailable = true
    return result
  } catch (error) {
    if (isMissingCache(error)) {
      cacheAvailable = false
      return fn()
    }
    throw error
  }
}
