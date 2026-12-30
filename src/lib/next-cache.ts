// Shared lazy `next/cache` loader for modules that must also run outside
// the Next server. Resolution is cached once per process; failure means the
// caller uses its no-cache fallback.
type NextCache = typeof import('next/cache')
let nextCache: NextCache | null | undefined

export const isMissingCache = (error: unknown) =>
  error instanceof Error && error.message.includes('incrementalCache missing')

export async function loadNextCache(): Promise<NextCache | null> {
  if (nextCache === undefined) {
    try {
      nextCache = await import('next/cache')
    } catch {
      nextCache = null
    }
  }
  return nextCache
}
