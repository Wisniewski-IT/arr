import fs from 'fs/promises'
import path from 'path'

import type { CollectionConfig, PayloadRequest, TypeWithID } from 'payload'

import type { Media } from '@/payload-types'

const SVG_CSP = "script-src 'none'; frame-src 'none'; object-src 'none'"

const byteRange = (header: null | string, size: number) => {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header ?? '')
  if (!match || (!match[1] && !match[2])) return { type: 'full' as const }
  let start: number
  let end: number
  if (match[1]) {
    start = Number(match[1])
    end = match[2] ? Number(match[2]) : size - 1
  } else {
    const suffix = Number(match[2])
    start = Math.max(0, size - suffix)
    end = size - 1
  }
  if (start >= size || end < start) return { type: 'invalid' as const }
  return {
    end: Math.min(end, size - 1),
    start,
    type: 'partial' as const,
  }
}

type UploadHandler = NonNullable<
  Extract<CollectionConfig['upload'], object>['handlers']
>[number]

const handler = async (
  req: PayloadRequest,
  {
    doc,
    params,
  }: {
    doc: TypeWithID
    params: { collection: string; filename: string; prefix?: string }
  },
) => {
  let media = doc as Media | undefined
  if (!media) {
    const found = await req.payload.find({
      collection: 'media',
      limit: 1,
      overrideAccess: true,
      req,
      where: { filename: { equals: params.filename } },
    })
    media = found.docs[0]
  }
  if (!media || media.mediaKind !== 'image' || media.visibility === 'public') return undefined

  const root = path.resolve('media')
  const filePath = path.resolve(root, params.filename)
  if (!filePath.startsWith(root + path.sep)) {
    return Response.json({ errors: [{ message: 'Invalid filename.' }] }, { status: 400 })
  }

  const data = await fs.readFile(filePath)
  const mimeType = media.mimeType ?? 'application/octet-stream'
  const headers = new Headers({
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'no-store',
    'Content-Type': mimeType,
  })
  if (mimeType === 'image/svg+xml') headers.set('Content-Security-Policy', SVG_CSP)

  const range = byteRange(req.headers.get('range'), data.length)
  if (range.type === 'invalid') {
    headers.set('Content-Range', `bytes */${data.length}`)
    return new Response(null, { headers, status: 416 })
  }
  if (range.type === 'partial') {
    const body = data.subarray(range.start, range.end + 1)
    headers.set('Content-Length', String(body.length))
    headers.set('Content-Range', `bytes ${range.start}-${range.end}/${data.length}`)
    return new Response(new Uint8Array(body), { headers, status: 206 })
  }
  headers.set('Content-Length', String(data.length))
  return new Response(new Uint8Array(data), { headers, status: 200 })
}

export const protectedMediaFileHandler = handler as UploadHandler
