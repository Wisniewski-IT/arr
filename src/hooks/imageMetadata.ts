import fs from 'fs/promises'

import type { CollectionBeforeChangeHook } from 'payload'

import { inspectRasterImage, isRasterImageType } from '../lib/image-metadata'

export const populateImageMetadata: CollectionBeforeChangeHook = async ({
  data,
  req,
}) => {
  const file = req.file
  const mimeType = typeof data.mimeType === 'string' ? data.mimeType : file?.mimetype
  if (!file || !mimeType) {
    return data
  }
  const mediaKind = mimeType.startsWith('image/') ? 'image' : 'non-image'
  if (!isRasterImageType(mimeType)) {
    return {
      ...data,
      mediaKind,
    }
  }

  const input = file.data?.length
    ? file.data
    : file.tempFilePath
      ? await fs.readFile(file.tempFilePath)
      : undefined
  const metadata = input
    ? await inspectRasterImage(input)
    : { animationState: 'unknown' as const }
  return {
    ...data,
    ...metadata,
    mediaKind,
  }
}
