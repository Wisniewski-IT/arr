import config from '@/payload.config'
import { getPayload } from '@/lib/payload'
import { getRequestDraft } from '@/lib/review'

// Shared read path for the named-structure demo templates (dashboard,
// docs, features, pricing): one draft-aware published-structure lookup,
// fail-open on any error so a missing/broken structure never breaks the
// page. `map` runs inside the same failure boundary as the fetch —
// malformed structure data falls back exactly like a failed query.
export const fetchStructureData = async <T>(
  name: string,
  map: (data: unknown) => T,
  fallback: T,
): Promise<T> => {
  try {
    const draft = await getRequestDraft()
    const payload = await getPayload({ config: await config })
    const { docs } = await payload.find({
      collection: 'structures',
      draft: draft,
      limit: 1,
      where: {
        name: { equals: name },
        ...(draft ? {} : { _status: { equals: 'published' } }),
      },
    })
    return map(docs[0]?.data)
  } catch {
    return fallback
  }
}
