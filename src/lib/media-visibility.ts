import type { Payload } from 'payload'

import type { Media } from '@/payload-types'

export type ReferenceVisibility = 'draft' | 'published'

export type ReferenceFlags = {
  draft: boolean
  published: boolean
}

export type SourcePathReference = {
  flags: ReferenceFlags
  sourcePath: string
  sourceRepo?: string
}

export type MediaReferenceScan = {
  filenames: Map<string, ReferenceFlags>
  mediaIds: Map<number, ReferenceFlags>
  sourcePaths: SourcePathReference[]
}

const emptyFlags = (): ReferenceFlags => ({ draft: false, published: false })

export const createMediaReferenceScan = (): MediaReferenceScan => ({
  filenames: new Map(),
  mediaIds: new Map(),
  sourcePaths: [],
})

const mark = (flags: ReferenceFlags, visibility: ReferenceVisibility) => {
  flags[visibility] = true
}

const marked = <T>(map: Map<T, ReferenceFlags>, key: T, visibility: ReferenceVisibility) => {
  const flags = map.get(key) ?? emptyFlags()
  mark(flags, visibility)
  map.set(key, flags)
}

const mediaId = (value: unknown): number | undefined => {
  if (typeof value === 'number' && Number.isInteger(value) && value > 0) return value
  if (typeof value === 'string' && /^\d+$/.test(value)) return Number(value)
  if (value && typeof value === 'object' && 'id' in value) {
    return mediaId((value as { id?: unknown }).id)
  }
  return undefined
}

export const addMediaReference = (
  scan: MediaReferenceScan,
  value: unknown,
  visibility: ReferenceVisibility,
) => {
  const id = mediaId(value)
  if (id) marked(scan.mediaIds, id, visibility)
}

const IMAGE_FILE_PATTERN = /\.(avif|gif|ico|jpe?g|png|svg|webp)$/i
const MEDIA_URL_PATTERN = /\/api\/media\/file\/([^\s"'<>?#)]+)/g
const SLIDE_MEDIA_PATTERN = /!\[media:(\d+)\]\(\)/g

export const isImageMedia = (media: {
  filename?: null | string
  mimeType?: null | string
}) =>
  media.mimeType?.startsWith('image/') === true ||
  (media.filename ? IMAGE_FILE_PATTERN.test(media.filename) : false)

export const extractArrMediaUrlReferences = (
  input: unknown,
  scan: MediaReferenceScan,
  visibility: ReferenceVisibility,
) => {
  if (typeof input !== 'string' || !input) return
  for (const match of input.matchAll(MEDIA_URL_PATTERN)) {
    try {
      const filename = decodeURIComponent(match[1])
      if (IMAGE_FILE_PATTERN.test(filename)) {
        marked(scan.filenames, filename, visibility)
      }
    } catch {
      marked(scan.filenames, match[1], visibility)
    }
  }
  for (const match of input.matchAll(SLIDE_MEDIA_PATTERN)) {
    marked(scan.mediaIds, Number(match[1]), visibility)
  }
}

export const extractLexicalUploadReferences = (
  input: unknown,
  scan: MediaReferenceScan,
  visibility: ReferenceVisibility,
) => {
  const visit = (value: unknown) => {
    if (!value || typeof value !== 'object') return
    if (Array.isArray(value)) {
      for (const item of value) visit(item)
      return
    }
    const record = value as Record<string, unknown>
    if (record.type === 'upload') {
      addMediaReference(scan, record.value, visibility)
    }
    for (const item of Object.values(record)) visit(item)
  }
  visit(input)
}

export const extractAgentAvatarReferences = (
  data: unknown,
  scan: MediaReferenceScan,
  visibility: ReferenceVisibility,
  sourceRepo?: string,
) => {
  const list = Array.isArray(data)
    ? data
    : data && typeof data === 'object' && Array.isArray((data as { agents?: unknown }).agents)
      ? (data as { agents: unknown[] }).agents
      : []
  for (const item of list) {
    if (!item || typeof item !== 'object') continue
    const avatar = (item as { avatar?: unknown }).avatar
    if (typeof avatar === 'string' && avatar) {
      const flags = emptyFlags()
      mark(flags, visibility)
      scan.sourcePaths.push({ flags, sourcePath: avatar, sourceRepo })
    }
  }
}

const scanMarkdownAndLexical = (
  doc: Record<string, unknown>,
  lexicalFields: string[],
  markdownFields: string[],
  scan: MediaReferenceScan,
  visibility: ReferenceVisibility,
) => {
  for (const field of lexicalFields) extractLexicalUploadReferences(doc[field], scan, visibility)
  for (const field of markdownFields) extractArrMediaUrlReferences(doc[field], scan, visibility)
}

const scanPageOrPost = (
  doc: Record<string, unknown>,
  scan: MediaReferenceScan,
  visibility: ReferenceVisibility,
) => {
  scanMarkdownAndLexical(doc, ['content'], ['markdownRaw'], scan, visibility)
}

const JOB_RICH_FIELDS = [
  'description',
  'responsibilities',
  'qualifications',
  'benefits',
  'contacts',
]
const JOB_MARKDOWN_FIELDS = JOB_RICH_FIELDS.map((field) => `${field}Raw`)

const scanJob = (
  doc: Record<string, unknown>,
  scan: MediaReferenceScan,
  visibility: ReferenceVisibility,
) => {
  scanMarkdownAndLexical(doc, JOB_RICH_FIELDS, JOB_MARKDOWN_FIELDS, scan, visibility)
  addMediaReference(scan, (doc.hiringOrganization as { logo?: unknown } | undefined)?.logo, visibility)
}

const scanStructure = (
  doc: Record<string, unknown>,
  scan: MediaReferenceScan,
  visibility: ReferenceVisibility,
) => {
  if (doc.name === 'agents') {
    extractAgentAvatarReferences(
      doc.data,
      scan,
      visibility,
      typeof doc.sourceRepo === 'string' ? doc.sourceRepo : undefined,
    )
  }
}

const scanVersionedCollection = async (
  payload: Payload,
  collection: 'jobs' | 'pages' | 'posts' | 'structures',
  scanDocument: (doc: Record<string, unknown>, scan: MediaReferenceScan, visibility: ReferenceVisibility) => void,
  scan: MediaReferenceScan,
) => {
  const published = await payload.find({
    collection,
    depth: 0,
    overrideAccess: true,
    pagination: false,
    where: { _status: { equals: 'published' } },
  })
  for (const doc of published.docs) scanDocument(doc as unknown as Record<string, unknown>, scan, 'published')

  const latest = await payload.find({
    collection,
    depth: 0,
    draft: true,
    overrideAccess: true,
    pagination: false,
  })
  for (const doc of latest.docs) {
    if ((doc as { _status?: unknown })._status !== 'published') {
      scanDocument(doc as unknown as Record<string, unknown>, scan, 'draft')
    }
  }
}

const mergeFlags = (target: ReferenceFlags, source?: ReferenceFlags) => {
  if (!source) return
  target.draft ||= source.draft
  target.published ||= source.published
}

export async function scanMediaReferences(payload: Payload): Promise<MediaReferenceScan> {
  const scan = createMediaReferenceScan()

  await scanVersionedCollection(payload, 'pages', scanPageOrPost, scan)
  await scanVersionedCollection(payload, 'posts', (doc, target, visibility) => {
    addMediaReference(target, doc.cover, visibility)
    scanPageOrPost(doc, target, visibility)
  }, scan)
  await scanVersionedCollection(payload, 'jobs', scanJob, scan)
  await scanVersionedCollection(payload, 'structures', scanStructure, scan)

  try {
    const theme = await payload.findGlobal({
      slug: 'theme',
      depth: 0,
      overrideAccess: true,
    })
    addMediaReference(scan, theme.logo, 'published')
    addMediaReference(scan, theme.favicon, 'published')
  } catch {
  }

  return scan
}

const sourcePathMatches = (
  reference: SourcePathReference,
  media: Media,
) => {
  if (!media.sourcePath || media.sourcePath !== reference.sourcePath) return false
  if (!reference.sourceRepo) return true
  return media.sourceRepo === reference.sourceRepo
}

export async function rebuildMediaVisibilityProjection(payload: Payload) {
  const scan = await scanMediaReferences(payload)
  const mediaResult = await payload.find({
    collection: 'media',
    depth: 0,
    overrideAccess: true,
    pagination: false,
  })

  let scannedImages = 0
  let updated = 0
  for (const media of mediaResult.docs as Media[]) {
    if (!isImageMedia(media)) continue
    scannedImages += 1
    const flags = emptyFlags()
    mergeFlags(flags, scan.mediaIds.get(media.id))
    if (media.filename) mergeFlags(flags, scan.filenames.get(media.filename))
    for (const reference of scan.sourcePaths) {
      if (sourcePathMatches(reference, media)) mergeFlags(flags, reference.flags)
    }

    const referenceState = flags.published
      ? 'published-visible'
      : flags.draft
        ? 'draft-only'
        : 'unreferenced'
    const visibility = flags.published ? 'public' : 'protected'
    if (media.referenceState !== referenceState || media.visibility !== visibility) {
      await payload.update({
        collection: 'media',
        id: media.id,
        context: { mediaVisibilityProjection: true },
        data: { referenceState, visibility },
        overrideAccess: true,
      })
      updated += 1
    }
  }

  return {
    media: mediaResult.docs.length,
    scannedImages,
    updated,
  }
}
