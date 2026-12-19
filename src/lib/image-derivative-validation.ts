import sharp from 'sharp'

export const validateImageDerivative = async ({
  alphaSource,
  buffer,
  contentType,
  expectedType,
  intrinsicHeight,
  intrinsicWidth,
  width,
}: {
  alphaSource?: boolean | null
  buffer: Buffer
  contentType: string
  expectedType: string
  intrinsicHeight?: null | number
  intrinsicWidth?: null | number
  width: number
}) => {
  if (!expectedType || contentType !== expectedType) return false
  try {
    const metadata = await sharp(buffer).metadata()
    const actualHeight = metadata.pageHeight ?? metadata.height
    if (metadata.width !== width || !actualHeight) return false
    if (intrinsicWidth && intrinsicHeight) {
      const expectedHeight = Math.round((width * intrinsicHeight) / intrinsicWidth)
      if (Math.abs(actualHeight - expectedHeight) > 1) return false
    }
    if (
      alphaSource === true &&
      ['image/avif', 'image/png', 'image/webp'].includes(contentType) &&
      metadata.hasAlpha === false
    ) {
      return false
    }
    return true
  } catch {
    return false
  }
}
