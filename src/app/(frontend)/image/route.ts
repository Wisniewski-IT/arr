import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'

import { imageOptimizerTransform } from 'next/experimental/image-optimizer-transform.js'
import sharp from 'sharp'

import type { Media } from '@/payload-types'
import config from '@/payload.config'

import { mediaVersionFingerprint, readAnimatedDerivative, writeAnimatedDerivatives } from '@/lib/animated-derivatives'
import { expectedDerivativeType, negotiatedImageFormat } from '@/lib/image-derivative'
import { internalImageOptimizerUrl } from '@/lib/image-optimizer-url'
import { validateImageDerivative } from '@/lib/image-derivative-validation'
import { FLUID_WIDTHS, OPTIMIZER_WIDTHS } from '@/lib/image-widths'
import { readLogoDerivative, writeLogoDerivatives } from '@/lib/logo-derivatives'
import {
  counterCropOrientation,
  cropIntrinsicDimensions,
  readStaticDerivative,
  selectStaticDerivativeFormat,
  writeStaticDerivativesForWidth,
} from '@/lib/static-derivatives'
import { staticCropFluidWidths } from '@/lib/static-derivatives'
import type { CropOrientation } from '@/lib/image-crops'
import { logoCandidateWidths } from '@/lib/logo-widths'
import { getPayload } from '@/lib/payload'
import { isEditor } from '@/lib/review'

export const dynamic = 'force-dynamic'

const internalToken = () =>
  crypto
    .createHash('sha256')
    .update(`${process.env.PAYLOAD_SECRET ?? ''}:arr-image-internal`)
    .digest('hex')

const errorResponse = (status: number, message: string) =>
  Response.json(
    { errors: [{ message }] },
    {
      headers: { 'Cache-Control': 'no-store' },
      status,
    },
  )

const validateDerivative = validateImageDerivative

const logDerivativeError = (scope: string, error: unknown, details: Record<string, unknown> = {}) => {
  console.error(`Image derivative ${scope}`, details, error)
}

const derivativeResponse = ({
  buffer,
  contentType,
  etag,
  publishedVisible,
}: {
  buffer: Buffer
  contentType: string
  etag?: string
  publishedVisible: boolean
}) => {
  const headers = new Headers({
    'Cache-Control': publishedVisible
      ? 'public, max-age=3600, must-revalidate'
      : 'no-store',
    'Content-Length': String(buffer.length),
    'Content-Type': contentType,
    Vary: 'Accept',
  })
  if (etag) headers.set('ETag', etag)
  return new Response(new Uint8Array(buffer), { headers, status: 200 })
}

const mediaFilePath = (filename: string) => {
  const root = path.resolve('media')
  const filePath = path.resolve(root, filename)
  if (!filePath.startsWith(root + path.sep)) return undefined
  return filePath
}


const optimizerSourceUrl = (media: Media) => {
  if (!media.url) return ''
  const url = new URL(media.url, 'http://arr.local')
  url.searchParams.set('v', media.sourceHash ?? `${media.id}:${media.updatedAt}`)
  return `${url.pathname}${url.search}`
}

const alphaSafePngDerivative = async ({
  media,
  width,
}: {
  media: Media
  width: number
}) => {
  if (!media.filename) return errorResponse(404, 'Media file is unavailable')
  const filePath = mediaFilePath(media.filename)
  if (!filePath) return errorResponse(400, 'Invalid media filename')
  const input = await fs.readFile(filePath)
  const result = await sharp(input)
    .rotate()
    .resize({ fit: 'inside', width, withoutEnlargement: true })
    .png()
    .toBuffer({ resolveWithObject: true })
  const valid = await validateDerivative({
    alphaSource: media.hasAlpha,
    buffer: result.data,
    contentType: 'image/png',
    expectedType: 'image/png',
    intrinsicHeight: media.intrinsicHeight ?? media.height,
    intrinsicWidth: media.intrinsicWidth ?? media.width,
    width,
  })
  if (!valid) return errorResponse(502, 'Image derivative did not match its promised representation')
  return derivativeResponse({
    buffer: result.data,
    contentType: 'image/png',
    etag: `${media.sourceHash ?? `${media.id}:${media.updatedAt}`}:${width}:png`,
    publishedVisible: media.visibility === 'public',
  })
}

const needsAlphaSafePngFallback = (accept: null | string, media: Media) =>
  media.hasAlpha !== false && !negotiatedImageFormat(accept)

const acceptsWebp = (accept: null | string) =>
  !accept ||
  accept.includes('image/webp') ||
  accept.includes('image/*') ||
  accept.includes('*/*')

const animatedDerivative = async ({
  accept,
  media,
  width,
}: {
  accept: null | string
  media: Media
  width: number
}) => {
  if (!acceptsWebp(accept)) {
    return errorResponse(422, 'No animation-preserving derivative format is acceptable to this client')
  }
  let buffer = await readAnimatedDerivative(media, width).catch(() => undefined)
  if (!buffer) {
    await writeAnimatedDerivatives(media)
    buffer = await readAnimatedDerivative(media, width).catch(() => undefined)
  }
  if (!buffer) {
    return errorResponse(502, 'Animated image derivative did not preserve its promised frame sequence')
  }
  const valid = await validateDerivative({
    alphaSource: media.hasAlpha,
    buffer,
    contentType: 'image/webp',
    expectedType: 'image/webp',
    intrinsicHeight: media.intrinsicHeight ?? media.height,
    intrinsicWidth: media.intrinsicWidth ?? media.width,
    width,
  })
  if (!valid) return errorResponse(502, 'Image derivative did not match its promised representation')
  return derivativeResponse({
    buffer,
    contentType: 'image/webp',
    etag: `${media.sourceHash ?? `${media.id}:${media.updatedAt}`}:${width}:animated-webp`,
    publishedVisible: media.visibility === 'public',
  })
}

const logoDerivative = async ({
  accept,
  media,
  width,
}: {
  accept: null | string
  media: Media
  width: number
}) => {
  if (!acceptsWebp(accept)) {
    return errorResponse(422, 'No alpha-capable logo derivative format is acceptable to this client')
  }
  let buffer = await readLogoDerivative(media, width)
  if (!buffer) {
    await writeLogoDerivatives(media)
    buffer = await readLogoDerivative(media, width)
  }
  if (!buffer) {
    return errorResponse(502, 'Logo image derivative could not be produced truthfully')
  }
  const valid = await validateDerivative({
    alphaSource: media.hasAlpha,
    buffer,
    contentType: 'image/webp',
    expectedType: 'image/webp',
    intrinsicHeight: media.intrinsicHeight ?? media.height,
    intrinsicWidth: media.intrinsicWidth ?? media.width,
    width,
  })
  if (!valid) return errorResponse(502, 'Image derivative did not match its promised representation')
  return derivativeResponse({
    buffer,
    contentType: 'image/webp',
    etag: `${media.sourceHash ?? `${media.id}:${media.updatedAt}`}:${width}:logo-webp`,
    publishedVisible: media.visibility === 'public',
  })
}

const pregeneratedStaticDerivative = async ({
  accept,
  crop,
  media,
  width,
}: {
  accept: null | string
  crop?: CropOrientation
  media: Media
  width: number
}) => {
  const format = selectStaticDerivativeFormat(media, accept)
  let derivative = await readStaticDerivative(media, width, format, undefined, crop)
  if (!derivative) {
    await writeStaticDerivativesForWidth(media, width, undefined, crop)
    derivative = await readStaticDerivative(media, width, format, undefined, crop)
  }
  if (!derivative) return undefined
  const cropTag = crop ? `crop-${crop}:` : ''
  return derivativeResponse({
    buffer: derivative.buffer,
    contentType: derivative.contentType,
    etag: `${mediaVersionFingerprint(media)}:${cropTag}${width}:static-${format}`,
    publishedVisible: media.visibility === 'public',
  })
}

const publicOptimizerDerivative = async ({
  accept,
  media,
  width,
}: {
  accept: null | string
  media: Media
  width: number
}) => {
  if (!media.url) return errorResponse(404, 'Media file is unavailable')
  if (needsAlphaSafePngFallback(accept, media)) {
    return alphaSafePngDerivative({ media, width })
  }
  const optimizerUrl = internalImageOptimizerUrl({
    sourceUrl: optimizerSourceUrl(media),
    width,
  })

  const upstream = await fetch(optimizerUrl, {
    cache: 'no-store',
    headers: {
      ...(accept ? { accept } : {}),
      'x-arr-image-internal': internalToken(),
    },
  })
  if (!upstream.ok) {
    logDerivativeError('upstream failed', new Error(`optimizer status ${upstream.status}`), {
      mediaId: media.id,
      width,
    })
    return errorResponse(upstream.status, 'Image derivative could not be produced')
  }
  const buffer = Buffer.from(await upstream.arrayBuffer())
  const contentType = upstream.headers.get('content-type')?.split(';')[0] ?? ''
  const valid = await validateDerivative({
    alphaSource: media.hasAlpha,
    buffer,
    contentType,
    expectedType: expectedDerivativeType(media.mimeType, accept),
    intrinsicHeight: media.intrinsicHeight ?? media.height,
    intrinsicWidth: media.intrinsicWidth ?? media.width,
    width,
  })
  if (!valid) {
    logDerivativeError('validation failed', new Error('public optimizer derivative mismatch'), {
      contentType,
      expectedType: expectedDerivativeType(media.mimeType, accept),
      intrinsicHeight: media.intrinsicHeight ?? media.height,
      intrinsicWidth: media.intrinsicWidth ?? media.width,
      mediaId: media.id,
      width,
    })
    return errorResponse(502, 'Image derivative did not match its promised representation')
  }
  return derivativeResponse({
    buffer,
    contentType,
    etag: upstream.headers.get('etag') ?? undefined,
    publishedVisible: true,
  })
}

const protectedOptimizerDerivative = async ({
  accept,
  media,
  width,
}: {
  accept: null | string
  media: Media
  width: number
}) => {
  if (!media.filename) return errorResponse(404, 'Media file is unavailable')
  if (needsAlphaSafePngFallback(accept, media)) {
    return alphaSafePngDerivative({ media, width })
  }
  const filePath = mediaFilePath(media.filename)
  if (!filePath) return errorResponse(400, 'Invalid media filename')
  const input = await fs.readFile(filePath)
  const result = await imageOptimizerTransform(
    {
      buffer: input,
      cacheControl: 'no-store',
      contentType: media.mimeType,
      etag: media.sourceHash ?? `${media.id}:${media.updatedAt}`,
    },
    {
      href: media.url ?? media.filename,
      mimeType: negotiatedImageFormat(accept),
      quality: 75,
      width,
    },
    { minimumCacheTTL: 0 },
  )
  if (!result.optimized) {
    return errorResponse(502, 'Image derivative could not be produced truthfully')
  }
  const valid = await validateDerivative({
    alphaSource: media.hasAlpha,
    buffer: result.buffer,
    contentType: result.contentType,
    expectedType: expectedDerivativeType(media.mimeType, accept),
    intrinsicHeight: media.intrinsicHeight ?? media.height,
    intrinsicWidth: media.intrinsicWidth ?? media.width,
    width,
  })
  if (!valid) return errorResponse(502, 'Image derivative did not match its promised representation')
  return derivativeResponse({
    buffer: result.buffer,
    contentType: result.contentType,
    etag: result.etag,
    publishedVisible: false,
  })
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const id = Number(searchParams.get('id'))
  const width = Number(searchParams.get('w'))
  const cropParam = searchParams.get('crop')
  if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(width) || width <= 0) {
    return errorResponse(400, 'Invalid image derivative parameters')
  }
  if (cropParam !== null && cropParam !== 'portrait' && cropParam !== 'landscape') {
    return errorResponse(400, 'Invalid image derivative crop parameter')
  }
  const crop = (cropParam ?? undefined) as CropOrientation | undefined

  const payload = await getPayload({ config: await config })
  let media: Media
  try {
    media = await payload.findByID({
      collection: 'media',
      depth: 0,
      id,
      overrideAccess: true,
    }) as Media
  } catch {
    return errorResponse(404, 'Media not found')
  }
  if (media.mediaKind !== 'image' || !media.mimeType) {
    return errorResponse(404, 'Image media not found')
  }

  const publishedVisible = media.visibility === 'public'
  const { user } = await payload.auth({ headers: request.headers })
  if (!publishedVisible && !isEditor(user)) {
    return errorResponse(403, 'Image media is not publicly visible')
  }

  const accept = request.headers.get('accept')
  const animationState = media.animationState ?? (media.mimeType === 'image/jpeg' ? 'static' : 'unknown')
  if (!OPTIMIZER_WIDTHS.includes(width)) {
    if (
      ['animated', 'static'].includes(animationState) &&
      logoCandidateWidths(media).includes(width)
    ) {
      try {
        return await logoDerivative({ accept, media, width })
      } catch (error) {
        logDerivativeError('logo derivative failed', error, { mediaId: media.id, width })
        return errorResponse(502, 'Logo image derivative could not be produced truthfully')
      }
    }
    return errorResponse(400, 'Image derivative width is not in the documented allowlist')
  }
  if (animationState === 'animated') {
    try {
      return await animatedDerivative({ accept, media, width })
    } catch (error) {
      logDerivativeError('animated derivative failed', error, { mediaId: media.id, width })
      return errorResponse(502, 'Animated image derivative could not be produced truthfully')
    }
  }
  if (animationState !== 'static') {
    return errorResponse(422, 'Unknown-image-state media cannot use runtime derivatives')
  }
  const intrinsicWidth = media.intrinsicWidth ?? media.width
  const intrinsicHeight = media.intrinsicHeight ?? media.height
  if (!intrinsicWidth || !intrinsicHeight || width > intrinsicWidth) {
    return errorResponse(400, 'Image derivative width exceeds the source representation')
  }
  if (crop) {
    if (crop !== counterCropOrientation(media)) {
      return errorResponse(400, 'Image derivative crop does not match the counter-orientation contract')
    }
    if (animationState !== 'static') {
      return errorResponse(422, 'Only static raster originals have counter-orientation crop derivatives')
    }
    const cropDimensions = cropIntrinsicDimensions(media, crop)
    if (!cropDimensions || width > cropDimensions.width) {
      return errorResponse(400, 'Image derivative width exceeds the cropped representation')
    }
    if (!staticCropFluidWidths(media, crop).includes(width)) {
      return errorResponse(400, 'Image derivative width is not in the documented allowlist')
    }
    try {
      const pregenerated = await pregeneratedStaticDerivative({ accept, crop, media, width })
      if (!pregenerated) {
        return errorResponse(502, 'Pre-generated crop derivative did not match its promised representation')
      }
      return pregenerated
    } catch (error) {
      logDerivativeError('crop derivative failed', error, { crop, mediaId: media.id, width })
      return errorResponse(502, 'Image crop derivative could not be produced')
    }
  }

  try {
    if ((FLUID_WIDTHS as readonly number[]).includes(width)) {
      const pregenerated = await pregeneratedStaticDerivative({ accept, media, width })
      if (!pregenerated) {
        return errorResponse(502, 'Pre-generated image derivative did not match its promised representation')
      }
      return pregenerated
    }
    return publishedVisible
      ? await publicOptimizerDerivative({ accept, media, width })
      : await protectedOptimizerDerivative({ accept, media, width })
  } catch (error) {
    logDerivativeError('failed', error, { mediaId: media.id, publishedVisible, width })
    return errorResponse(502, 'Image derivative could not be produced')
  }
}
