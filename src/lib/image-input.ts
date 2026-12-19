import { APIError } from 'payload'

export const IMAGE_UPLOAD_REQUEST_LIMIT_BYTES = 8 * 1024 * 1024

const IMAGE_TYPES: Record<string, { mime: string; aliases?: string[] }> = {
  '.avif': { mime: 'image/avif' },
  '.gif': { mime: 'image/gif' },
  '.ico': { aliases: ['image/vnd.microsoft.icon'], mime: 'image/x-icon' },
  '.jpeg': { mime: 'image/jpeg' },
  '.jpg': { mime: 'image/jpeg' },
  '.png': { mime: 'image/png' },
  '.svg': { mime: 'image/svg+xml' },
  '.webp': { mime: 'image/webp' },
}

const extensionOf = (filename: string) => {
  const index = filename.lastIndexOf('.')
  return index >= 0 ? filename.slice(index).toLowerCase() : ''
}

const hasAvifBrand = (input: Uint8Array) => {
  if (input.length < 16 || input[4] !== 0x66 || input[5] !== 0x74 || input[6] !== 0x79 || input[7] !== 0x70) {
    return false
  }
  const brands = Buffer.from(input.slice(8, Math.min(input.length, 64))).toString('latin1')
  return /\0?(avif|avis)\0?/.test(brands) || brands.includes('avif') || brands.includes('avis')
}

export const sniffImageMimeType = (input: Uint8Array): string | undefined => {
  if (
    input.length >= 8 &&
    input[0] === 0x89 && input[1] === 0x50 && input[2] === 0x4e && input[3] === 0x47 &&
    input[4] === 0x0d && input[5] === 0x0a && input[6] === 0x1a && input[7] === 0x0a
  ) {
    return 'image/png'
  }
  if (input.length >= 3 && input[0] === 0xff && input[1] === 0xd8 && input[2] === 0xff) {
    return 'image/jpeg'
  }
  if (input.length >= 6 && input[0] === 0x47 && input[1] === 0x49 && input[2] === 0x46 && input[3] === 0x38) {
    return 'image/gif'
  }
  if (
    input.length >= 12 &&
    input[0] === 0x52 && input[1] === 0x49 && input[2] === 0x46 && input[3] === 0x46 &&
    input[8] === 0x57 && input[9] === 0x45 && input[10] === 0x42 && input[11] === 0x50
  ) {
    return 'image/webp'
  }
  if (hasAvifBrand(input)) {
    return 'image/avif'
  }
  if (input.length >= 4 && input[0] === 0x00 && input[1] === 0x00 && input[2] === 0x01 && input[3] === 0x00) {
    return 'image/x-icon'
  }
  const text = Buffer.from(input.slice(0, 512)).toString('utf8').replace(/^\uFEFF/, '').trimStart()
  if (text.startsWith('<svg') || (text.startsWith('<?xml') && text.slice(0, 512).includes('<svg'))) {
    return 'image/svg+xml'
  }
  return undefined
}

const headerValue = (headers: unknown, name: string): string | undefined => {
  if (!headers) {
    return undefined
  }
  if (headers instanceof Headers) {
    return headers.get(name) ?? undefined
  }
  const record = headers as Record<string, unknown>
  return (record[name] ?? record[name.toLowerCase()]) as string | undefined
}

export const multipartContentLength = (headers: unknown): number | undefined => {
  const value = headerValue(headers, 'content-length')
  const length = value ? Number.parseInt(value, 10) : Number.NaN
  return Number.isSafeInteger(length) && length >= 0 ? length : undefined
}

export function validateImageUploadInput({
  contentLength,
  data,
  filename,
  mimeType,
}: {
  contentLength?: number
  data: Uint8Array
  filename: string
  mimeType?: string
}): 'image' | 'non-image' {
  const extension = extensionOf(filename)
  const expected = IMAGE_TYPES[extension]
  const actualMime = sniffImageMimeType(data)
  const imageLike = Boolean(expected || actualMime || mimeType?.startsWith('image/'))
  if (!imageLike) {
    return 'non-image'
  }
  if (!expected) {
    throw new APIError(
      `Unsupported image input '${filename}'. Supported image extensions: ${Object.keys(IMAGE_TYPES).join(', ')}.`,
      400,
    )
  }
  if (!actualMime) {
    throw new APIError(`Image input '${filename}' is corrupt or does not contain a supported ${extension} image.`, 400)
  }
  const expectedMimes = [expected.mime, ...(expected.aliases ?? [])]
  if (!expectedMimes.includes(actualMime)) {
    throw new APIError(
      `Image input '${filename}' is mislabeled: extension ${extension} expects ${expected.mime}, but the bytes are ${actualMime}.`,
      400,
    )
  }
  if (!mimeType || !expectedMimes.includes(mimeType)) {
    throw new APIError(
      `Image input '${filename}' is mislabeled: extension ${extension} expects MIME ${expected.mime}, got '${mimeType || 'missing'}'.`,
      400,
    )
  }
  if (
    (contentLength != null && contentLength > IMAGE_UPLOAD_REQUEST_LIMIT_BYTES) ||
    (contentLength == null && data.byteLength >= IMAGE_UPLOAD_REQUEST_LIMIT_BYTES)
  ) {
    throw new APIError(
      `Image upload exceeds the 8 MiB multipart request-body limit (${contentLength ?? `at least ${data.byteLength}`} bytes). Reduce the source image or upload a smaller file.`,
      413,
    )
  }
  return 'image'
}

const ICO_MIME_TYPES = new Set(['image/vnd.microsoft.icon', 'image/x-icon'])

export const isIcoMedia = (media: {
  filename?: null | string
  mimeType?: null | string
}) =>
  (media.mimeType ? ICO_MIME_TYPES.has(media.mimeType) : false) ||
  media.filename?.toLowerCase().endsWith('.ico') === true

export const isSupportedImageMedia = (
  media: {
    filename?: null | string
    mediaKind?: null | string
    mimeType?: null | string
  },
  { allowIco = false }: { allowIco?: boolean } = {},
) => {
  const extension = media.filename ? extensionOf(media.filename) : ''
  const supportedType = Boolean(extension && IMAGE_TYPES[extension])
  const imageKind = media.mediaKind
    ? media.mediaKind === 'image'
    : media.mimeType?.startsWith('image/') === true || supportedType
  return imageKind && supportedType && (allowIco || !isIcoMedia(media))
}

export const validateImageRelationship = ({
  allowIco = false,
  label = 'Image',
}: {
  allowIco?: boolean
  label?: string
} = {}) =>
  async (
    value: unknown,
    options: unknown,
  ): Promise<true | string> => {
    const { req } = options as {
      req: { payload: { findByID: (args: unknown) => Promise<unknown> } }
    }
    if (value == null || value === '') return true
    let media = value && typeof value === 'object' ? value as Record<string, unknown> : undefined
    if (!media || typeof media.mimeType !== 'string') {
      const id = typeof value === 'object' && value !== null && 'id' in value
        ? (value as { id: unknown }).id
        : value
      media = await req.payload.findByID({
        collection: 'media',
        depth: 0,
        id,
        overrideAccess: true,
      }) as Record<string, unknown>
    }
    if (!isSupportedImageMedia(media, { allowIco })) {
      return `${label} must reference a supported image media document${allowIco ? '' : ' (ICO is favicon-only)'}`
    }
    return true
  }
