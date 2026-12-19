import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'

import { imageOptimizerTransform } from 'next/experimental/image-optimizer-transform.js'
import sharp from 'sharp'

import type { Media } from '@/payload-types'
import config from '@/payload.config'

import { expectedDerivativeType, negotiatedImageFormat } from '@/lib/image-derivative'
import { OPTIMIZER_WIDTHS } from '@/lib/image-widths'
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

const validateDerivative = async ({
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
    if (metadata.width !== width || !metadata.height) return false
    if (intrinsicWidth && intrinsicHeight) {
      const expectedHeight = Math.round((width * intrinsicHeight) / intrinsicWidth)
      if (Math.abs(metadata.height - expectedHeight) > 1) return false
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

const publicOptimizerDerivative = async ({
  accept,
  media,
  request,
  width,
}: {
  accept: null | string
  media: Media
  request: Request
  width: number
}) => {
  if (!media.url) return errorResponse(404, 'Media file is unavailable')
  const optimizerUrl = new URL('/_next/image', request.url)
  optimizerUrl.searchParams.set('url', media.url)
  optimizerUrl.searchParams.set('w', String(width))
  optimizerUrl.searchParams.set('q', '75')

  const upstream = await fetch(optimizerUrl, {
    cache: 'no-store',
    headers: {
      ...(accept ? { accept } : {}),
      'x-arr-image-internal': internalToken(),
    },
  })
  if (!upstream.ok) {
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
  if (!valid) return errorResponse(502, 'Image derivative did not match its promised representation')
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
  const root = path.resolve('media')
  const filePath = path.resolve(root, media.filename)
  if (!filePath.startsWith(root + path.sep)) {
    return errorResponse(400, 'Invalid media filename')
  }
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
  if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(width) || !OPTIMIZER_WIDTHS.includes(width)) {
    return errorResponse(400, 'Invalid image derivative parameters')
  }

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

  const animationState = media.animationState ?? (media.mimeType === 'image/jpeg' ? 'static' : 'unknown')
  if (animationState !== 'static') {
    return errorResponse(422, 'Animated or unknown-image-state media cannot use runtime derivatives')
  }
  const intrinsicWidth = media.intrinsicWidth ?? media.width
  const intrinsicHeight = media.intrinsicHeight ?? media.height
  if (!intrinsicWidth || !intrinsicHeight || width > intrinsicWidth) {
    return errorResponse(400, 'Image derivative width exceeds the source representation')
  }

  const accept = request.headers.get('accept')
  if (
    (media.mimeType === 'image/avif' || media.mimeType === 'image/webp') &&
    media.hasAlpha !== false &&
    !negotiatedImageFormat(accept)
  ) {
    return errorResponse(422, 'Alpha-preserving fallback is unavailable for this client')
  }

  try {
    return publishedVisible
      ? await publicOptimizerDerivative({ accept, media, request, width })
      : await protectedOptimizerDerivative({ accept, media, width })
  } catch {
    return errorResponse(502, 'Image derivative could not be produced')
  }
}
