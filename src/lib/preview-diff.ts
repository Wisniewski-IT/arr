

import config from '@/payload.config'

import { annotateWordDiff } from './word-diff'

import { getPayload } from '@/lib/payload'
export type DiffCollection = 'jobs' | 'pages' | 'posts'

// Loads the latest published version behind a draft document and returns
// a copy of the draft with the selected rich-text fields annotated against
// it. Drafts without a published baseline return unchanged — the diff is
// only meaningful against a previous version (new content is not "changed").
export async function withPublishedWordDiff<
  Doc extends { id: number; _status?: null | string },
>(
  collection: DiffCollection,
  doc: Doc,
  fields: readonly (keyof Doc & string)[],
): Promise<Doc> {
  if (doc._status !== 'draft' || !fields.length) {
    return doc
  }

  const payload = await getPayload({ config: await config })
  const { docs } = await payload.findVersions({
    collection,
    depth: 0,
    limit: 1,
    pagination: false,
    sort: '-updatedAt',
    where: {
      parent: { equals: doc.id },
      'version._status': { equals: 'published' },
    },
  })
  if (!docs[0]?.version) {
    return doc
  }
  const baseline = docs[0].version as unknown as Record<string, unknown>
  const source = doc as unknown as Record<string, unknown>
  const result: Record<string, unknown> = { ...doc }

  for (const field of fields) {
    result[field] = annotateWordDiff(source[field], baseline[field])
  }

  return result as Doc
}
