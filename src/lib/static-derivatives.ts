import fs from 'fs/promises'
import path from 'path'

import sharp from 'sharp'

import type { Media } from '@/payload-types'

import { mediaFilePath, mediaVersionFingerprint } from './animated-derivatives'
import { validateImageDerivative } from './image-derivative-validation'
import { FLUID_WIDTHS } from './image-widths'

const MEDIA_ROOT = path.resolve('media')

export type StaticDerivativeFormat = 'avif' | 'fallback' | 'webp'

export const staticFluidWidths = (media: Media) => {
  const intrinsicWidth = media.intrinsicWidth ?? media.width
  if (!intrinsicWidth) return []
  return (FLUID_WIDTHS as readonly number[]).filter((width) => width <= intrinsicWidth)
}

export const staticDerivativeCacheDirectory = (
  id: number,
  fingerprint: string,
  mediaRoot = MEDIA_ROOT,
) => path.join(mediaRoot, '.arr-image-cache', String(id), fingerprint)

export const fallbackDerivativeType = (media: Media) => {
  if (media.hasAlpha === true) return 'image/png'
  if (
    media.mimeType === 'image/gif' ||
    media.mimeType === 'image/jpeg' ||
    media.mimeType === 'image/png'
  ) {
    return media.mimeType
  }
  return 'image/jpeg'
}

export const selectStaticDerivativeFormat = (
  media: Media,
  accept: null | string,
): StaticDerivativeFormat => {
  if (accept?.includes('image/avif')) return 'avif'
  if (accept?.includes('image/webp')) return 'webp'
  return 'fallback'
}

const extensionForType = (contentType: string) =>
  contentType === 'image/png'
    ? 'png'
    : contentType === 'image/gif'
      ? 'gif'
      : 'jpg'

export const staticDerivativePath = (
  media: Media,
  width: number,
  format: StaticDerivativeFormat,
  mediaRoot = MEDIA_ROOT,
) => {
  const fingerprint = mediaVersionFingerprint(media)
  const directory = staticDerivativeCacheDirectory(media.id, fingerprint, mediaRoot)
  const extension = format === 'fallback'
    ? extensionForType(fallbackDerivativeType(media))
    : format
  return path.join(directory, `${width}.${format}.${extension}`)
}

const encodeFallback = (
  pipeline: ReturnType<typeof sharp>,
  contentType: string,
) => {
  if (contentType === 'image/png') return pipeline.png()
  if (contentType === 'image/gif') return pipeline.gif()
  return pipeline.jpeg({ mozjpeg: true, quality: 75 })
}

const writeOneWidth = async (
  input: Buffer,
  media: Media,
  width: number,
  mediaRoot: string,
) => {
  const resized = await sharp(input)
    .rotate()
    .resize({ fit: 'inside', width, withoutEnlargement: true })
    .raw()
    .toBuffer({ resolveWithObject: true })
  const raw = () => sharp(resized.data, {
    raw: {
      channels: resized.info.channels,
      height: resized.info.height,
      width: resized.info.width,
    },
  })
  const fallbackType = fallbackDerivativeType(media)
  const outputs = await Promise.all([
    raw().avif({ effort: 3, quality: 47 }).toBuffer(),
    raw().webp({ quality: 75 }).toBuffer(),
    encodeFallback(raw(), fallbackType).toBuffer(),
  ] as const)
  const encoded: [StaticDerivativeFormat, Buffer, string][] = [
    ['avif', outputs[0], 'image/avif'],
    ['webp', outputs[1], 'image/webp'],
    ['fallback', outputs[2], fallbackType],
  ]

  for (const [format, buffer, contentType] of encoded) {
    const valid = await validateImageDerivative({
      alphaSource: media.hasAlpha,
      buffer,
      contentType,
      expectedType: contentType,
      intrinsicHeight: media.intrinsicHeight ?? media.height,
      intrinsicWidth: media.intrinsicWidth ?? media.width,
      width,
    })
    if (!valid) {
      throw new Error(`Static derivative ${width}w ${format} for media ${media.id} is not truthful`)
    }
    const outputPath = staticDerivativePath(media, width, format, mediaRoot)
    const temporary = `${outputPath}.tmp`
    await fs.writeFile(temporary, buffer)
    await fs.rename(temporary, outputPath)
  }
}

export const pruneMediaDerivativeCache = async (
  id: number,
  fingerprint?: string,
  mediaRoot = MEDIA_ROOT,
) => {
  const idRoot = path.join(mediaRoot, '.arr-image-cache', String(id))
  if (!fingerprint) {
    await fs.rm(idRoot, { force: true, recursive: true })
    return
  }
  const entries = await fs.readdir(idRoot, { withFileTypes: true }).catch(() => [])
  await Promise.all(entries.map(async (entry) => {
    if (entry.isDirectory() && entry.name !== fingerprint) {
      await fs.rm(path.join(idRoot, entry.name), { force: true, recursive: true })
    }
  }))
}

export const writeStaticDerivativesForWidth = async (
  media: Media,
  width: number,
  mediaRoot = MEDIA_ROOT,
) => {
  if (media.animationState !== 'static' || !media.filename) return false
  if (!staticFluidWidths(media).includes(width)) return false
  const inputPath = mediaFilePath(media.filename, mediaRoot)
  if (!inputPath) throw new Error(`Invalid static media filename '${media.filename}'`)
  const input = await fs.readFile(inputPath)
  const directory = staticDerivativeCacheDirectory(
    media.id,
    mediaVersionFingerprint(media),
    mediaRoot,
  )
  await fs.mkdir(directory, { recursive: true })
  await writeOneWidth(input, media, width, mediaRoot)
  return true
}

export const writeStaticDerivatives = async (media: Media, mediaRoot = MEDIA_ROOT) => {
  if (media.animationState !== 'static') return []
  const widths = staticFluidWidths(media)
  if (!widths.length || !media.filename) return []
  const inputPath = mediaFilePath(media.filename, mediaRoot)
  if (!inputPath) throw new Error(`Invalid static media filename '${media.filename}'`)
  const input = await fs.readFile(inputPath)
  const directory = staticDerivativeCacheDirectory(
    media.id,
    mediaVersionFingerprint(media),
    mediaRoot,
  )
  await fs.mkdir(directory, { recursive: true })
  const written: number[] = []
  for (const width of widths) {
    const expectedPaths: StaticDerivativeFormat[] = ['avif', 'webp', 'fallback']
    const existing = await Promise.all(expectedPaths.map((format) =>
      fs.access(staticDerivativePath(media, width, format, mediaRoot)).then(() => true, () => false),
    ))
    if (existing.every(Boolean)) {
      written.push(width)
      continue
    }
    await writeOneWidth(input, media, width, mediaRoot)
    written.push(width)
  }
  await pruneMediaDerivativeCache(media.id, mediaVersionFingerprint(media), mediaRoot)
  return written
}

export const readStaticDerivative = async (
  media: Media,
  width: number,
  format: StaticDerivativeFormat,
  mediaRoot = MEDIA_ROOT,
) => {
  if (!staticFluidWidths(media).includes(width)) return undefined
  try {
    const buffer = await fs.readFile(staticDerivativePath(media, width, format, mediaRoot))
    const contentType = format === 'avif'
      ? 'image/avif'
      : format === 'webp'
        ? 'image/webp'
        : fallbackDerivativeType(media)
    const valid = await validateImageDerivative({
      alphaSource: media.hasAlpha,
      buffer,
      contentType,
      expectedType: contentType,
      intrinsicHeight: media.intrinsicHeight ?? media.height,
      intrinsicWidth: media.intrinsicWidth ?? media.width,
      width,
    })
    return valid ? { buffer, contentType } : undefined
  } catch {
    return undefined
  }
}
