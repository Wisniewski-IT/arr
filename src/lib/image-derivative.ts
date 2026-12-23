export const imageDerivativeUrl = (id: number, width: number, crop?: 'landscape' | 'portrait') =>
  `/image?id=${id}&w=${width}${crop ? `&crop=${crop}` : ''}`

export const negotiatedImageFormat = (accept: null | string) => {
  if (!accept) return ''
  if (accept.includes('image/avif')) return 'image/avif'
  if (accept.includes('image/webp')) return 'image/webp'
  return ''
}

export const expectedDerivativeType = (
  sourceType: null | string | undefined,
  accept: null | string,
) => {
  const negotiated = negotiatedImageFormat(accept)
  if (negotiated) return negotiated
  if (sourceType === 'image/avif' || sourceType === 'image/webp') return 'image/jpeg'
  return sourceType ?? ''
}
