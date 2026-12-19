import type { Payload, PayloadRequest, Where } from 'payload'

export const PAYLOAD_BATCH_LIMIT = 100

type BatchCollection = 'jobs' | 'media' | 'pages' | 'posts' | 'structures'

export type BatchFindArgs = {
  collection: BatchCollection
  depth?: number
  draft?: boolean
  overrideAccess?: boolean
  req?: PayloadRequest
  where?: Where
}

// Read a potentially large result set in bounded database round trips.
// Callers still receive every matching document; the batching keeps any
// single query cost bounded instead of using Payload's unbounded mode.
export async function findPayloadDocsInBatches<T>(
  payload: Payload,
  args: BatchFindArgs,
): Promise<T[]> {
  const docs: T[] = []
  for (let page = 1; ; page += 1) {
    const result = await payload.find({
      collection: args.collection,
      depth: args.depth,
      draft: args.draft,
      limit: PAYLOAD_BATCH_LIMIT,
      overrideAccess: args.overrideAccess,
      page,
      pagination: true,
      req: args.req,
      where: args.where,
    })
    docs.push(...(result.docs as T[]))
    if (!result.hasNextPage) return docs
  }
}
