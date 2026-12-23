// Dependency-free crop contract shared by the static derivative pipeline and
// the client-safe responsive descriptor — do not import sharp/fs here.
import type { Media } from '@/payload-types'

import { FLUID_WIDTHS } from './image-widths'

export type CropOrientation = 'landscape' | 'portrait'

const CROP_ASPECTS: Record<CropOrientation, number> = {
  landscape: 3 / 2,
  portrait: 4 / 5,
}

export const mediaOrientation = (
  media: Media,
): 'landscape' | 'portrait' | 'square' | undefined => {
  const width = media.intrinsicWidth ?? media.width
  const height = media.intrinsicHeight ?? media.height
  if (!width || !height) return undefined
  const ratio = width / height
  if (ratio >= 0.95 && ratio <= 1.05) return 'square'
  return ratio > 1 ? 'landscape' : 'portrait'
}

export const counterCropOrientation = (media: Media): CropOrientation | undefined => {
  const orientation = mediaOrientation(media)
  if (orientation === 'landscape') return 'portrait'
  if (orientation === 'portrait') return 'landscape'
  return undefined
}

export const cropIntrinsicDimensions = (
  media: Media,
  crop: CropOrientation,
): { height: number; width: number } | undefined => {
  const width = media.intrinsicWidth ?? media.width
  const height = media.intrinsicHeight ?? media.height
  if (!width || !height) return undefined
  const aspect = CROP_ASPECTS[crop]
  let cropWidth = width
  let cropHeight = Math.round(cropWidth / aspect)
  if (cropHeight > height) {
    cropHeight = height
    cropWidth = Math.round(cropHeight * aspect)
  }
  return { height: cropHeight, width: cropWidth }
}

export const staticCropFluidWidths = (media: Media, crop: CropOrientation) => {
  const dimensions = cropIntrinsicDimensions(media, crop)
  if (!dimensions) return []
  const widths: number[] = (FLUID_WIDTHS as readonly number[]).filter((width) => width <= dimensions.width)
  if (
    dimensions.width < 2560 &&
    !widths.includes(dimensions.width) &&
    widths.length &&
    widths[widths.length - 1] < dimensions.width
  ) {
    widths.push(dimensions.width)
  }
  return widths
}

