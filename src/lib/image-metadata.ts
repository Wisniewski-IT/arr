import sharp from 'sharp'

const RASTER_IMAGE_TYPES = new Set([
  'image/avif',
  'image/gif',
  'image/jpeg',
  'image/png',
  'image/webp',
])

export type RasterImageMetadata =
  | {
      animationState: 'animated' | 'static'
      hasAlpha: boolean | null
      intrinsicHeight: number
      intrinsicWidth: number
    }
  | { animationState: 'unknown' }

export const isRasterImageType = (mimeType: string) =>
  RASTER_IMAGE_TYPES.has(mimeType)

export async function inspectRasterImage(
  input: Buffer | Uint8Array,
): Promise<RasterImageMetadata> {
  try {
    const metadata = await sharp(input, { animated: true }).metadata()
    if (!metadata.width || !metadata.height) {
      return { animationState: 'unknown' }
    }
    const pages = metadata.pages ?? 1
    const orientedHeight = metadata.autoOrient?.height ?? metadata.height
    const frameHeight = pages > 1 ? orientedHeight / pages : orientedHeight
    return {
      animationState: pages > 1 ? 'animated' : 'static',
      hasAlpha: metadata.hasAlpha ?? null,
      intrinsicHeight: Math.round(frameHeight),
      intrinsicWidth: Math.round(metadata.autoOrient?.width ?? metadata.width),
    }
  } catch {
    return { animationState: 'unknown' }
  }
}
