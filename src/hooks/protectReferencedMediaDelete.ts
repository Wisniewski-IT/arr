import { APIError, type CollectionBeforeDeleteHook } from 'payload'

import type { Media } from '@/payload-types'

export const protectReferencedMediaDelete: CollectionBeforeDeleteHook = async ({
  collection,
  id,
  req,
}) => {
  const media = await req.payload.findByID({
    collection: collection.slug as 'media',
    depth: 0,
    id,
    overrideAccess: true,
    req,
  }) as Media
  const isImage = media.mediaKind === 'image' || media.mimeType?.startsWith('image/')
  if (isImage && (media.referenceState === 'draft-only' || media.referenceState === 'published-visible')) {
    throw new APIError(
      `Image media ${id} is still referenced by ${media.referenceState === 'published-visible' ? 'published' : 'draft'} content and cannot be deleted`,
      409,
    )
  }
}
