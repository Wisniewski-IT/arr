import fs from 'fs/promises'
import path from 'path'

import type { Payload } from 'payload'

import type { Media } from '@/payload-types'

import { inspectRasterImage, isRasterImageType } from './image-metadata'
import { isImageMedia } from './media-visibility'
import { findPayloadDocsInBatches } from './payload-batch'

const extensionMimeType = (filename?: null | string) => {
  switch (path.extname(filename ?? '').toLowerCase()) {
    case '.avif':
      return 'image/avif'
    case '.gif':
      return 'image/gif'
    case '.jpeg':
    case '.jpg':
      return 'image/jpeg'
    case '.png':
      return 'image/png'
    case '.webp':
      return 'image/webp'
    default:
      return undefined
  }
}

export async function backfillImageMetadata(payload: Payload) {
  const docs = await findPayloadDocsInBatches<Media>(payload, {
    collection: 'media',
    depth: 0,
    overrideAccess: true,
  })
  let scanned = 0
  let updated = 0
  for (const media of docs) {
    if (!isImageMedia(media) || !media.filename) continue
    const mimeType = media.mimeType ?? extensionMimeType(media.filename)
    if (!mimeType || !isRasterImageType(mimeType)) continue
    if (
      media.animationState !== 'unknown' &&
      media.intrinsicWidth &&
      media.intrinsicHeight &&
      media.hasAlpha !== undefined
    ) {
      continue
    }
    scanned += 1
    try {
      const root = path.resolve('media')
      const filePath = path.resolve(root, media.filename)
      if (!filePath.startsWith(root + path.sep)) continue
      const input = await fs.readFile(filePath)
      const metadata = await inspectRasterImage(input)
      await payload.update({
        collection: 'media',
        id: media.id,
        context: { mediaVisibilityProjection: true },
        data: {
          ...metadata,
          mediaKind: 'image',
        },
        overrideAccess: true,
      })
      updated += 1
    } catch {
      if (media.animationState !== 'unknown') {
        await payload.update({
          collection: 'media',
          id: media.id,
          context: { mediaVisibilityProjection: true },
          data: { animationState: 'unknown', mediaKind: 'image' },
          overrideAccess: true,
        })
        updated += 1
      }
    }
  }
  return { scanned, updated }
}
