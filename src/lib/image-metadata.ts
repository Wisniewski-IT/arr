import sharp from 'sharp'

const RASTER_IMAGE_TYPES = new Set([
  'image/avif',
  'image/gif',
  'image/jpeg',
  'image/png',
  'image/webp',
])

export type RasterImageMetadata = {
  animationState: 'animated' | 'static' | 'unknown'
  hasAlpha?: boolean | null
  intrinsicHeight?: number
  intrinsicWidth?: number
}

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

const hasApngControlChunk = (input: Buffer | Uint8Array) =>
  Buffer.from(input.subarray(0, 8)).equals(PNG_SIGNATURE) &&
  Buffer.from(input).includes(Buffer.from('acTL', 'ascii'))

export const isRasterImageType = (mimeType: string) =>
  RASTER_IMAGE_TYPES.has(mimeType)

export async function inspectRasterImage(
  input: Buffer | Uint8Array,
): Promise<RasterImageMetadata> {
  // libvips/sharp does not expose or preserve APNG frame sequences. Treating
  // detected APNG as unknown collapses delivery to the original rather than
  // flattening or misdescribing it through an untruthful derivative.
  const apng = hasApngControlChunk(input)
  try {
    const metadata = await sharp(input, { animated: !apng }).metadata()
    if (!metadata.width || !metadata.height) {
      return { animationState: 'unknown' }
    }
    const pages = apng ? 1 : metadata.pages ?? 1
    const orientedHeight = metadata.autoOrient?.height ?? metadata.height
    const frameHeight = pages > 1 ? orientedHeight / pages : orientedHeight
    return {
      animationState: apng ? 'unknown' : pages > 1 ? 'animated' : 'static',
      hasAlpha: metadata.hasAlpha ?? null,
      intrinsicHeight: Math.round(frameHeight),
      intrinsicWidth: Math.round(metadata.autoOrient?.width ?? metadata.width),
    }
  } catch {
    return { animationState: 'unknown' }
  }
}
