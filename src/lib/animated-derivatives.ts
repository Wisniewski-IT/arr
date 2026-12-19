import fs from 'fs/promises'
import path from 'path'

import sharp from 'sharp'

import type { Media } from '@/payload-types'

import { OPTIMIZER_WIDTHS } from './image-widths'

const MEDIA_ROOT = path.resolve('media')

export const mediaVersionFingerprint = (media: Media) =>
  String(media.sourceHash ?? media.updatedAt ?? media.id)
    .replace(/[^a-zA-Z0-9._-]/g, '-')

const derivativeCacheDirectory = (id: number, fingerprint: string, mediaRoot: string) =>
  path.join(mediaRoot, '.arr-image-cache', String(id), fingerprint)

export const mediaFilePath = (filename: string, mediaRoot = MEDIA_ROOT) => {
  const root = path.resolve(mediaRoot)
  const filePath = path.resolve(root, filename)
  return filePath.startsWith(root + path.sep) ? filePath : undefined
}

export const animatedDerivativePaths = (
  id: number,
  width: number,
  mediaRoot = MEDIA_ROOT,
  fingerprint = '',
) => {
  const directory = derivativeCacheDirectory(id, fingerprint, mediaRoot)
  return {
    derivative: path.join(directory, `${width}.webp`),
    metadata: path.join(directory, `${width}.json`),
  }
}

const frameTiming = (value: number[] | undefined) => value ?? []

const sameTiming = (left: number[] | undefined, right: number[] | undefined) => {
  const a = frameTiming(left)
  const b = frameTiming(right)
  return a.length === b.length && a.every((value, index) => Math.abs(value - (b[index] ?? 0)) <= 1)
}

export async function writeAnimatedDerivatives(media: Media, mediaRoot = MEDIA_ROOT) {
  if (media.animationState !== 'animated' || !media.filename) return []
  const intrinsicWidth = media.intrinsicWidth ?? media.width
  const intrinsicHeight = media.intrinsicHeight ?? media.height
  if (!intrinsicWidth || !intrinsicHeight) return []
  const inputPath = mediaFilePath(media.filename, mediaRoot)
  if (!inputPath) throw new Error(`Invalid animated media filename '${media.filename}'`)
  const input = await fs.readFile(inputPath)
  const inputMetadata = await sharp(input, { animated: true }).metadata()
  const widths = OPTIMIZER_WIDTHS.filter((width) => width <= intrinsicWidth)
  const fingerprint = mediaVersionFingerprint(media)
  const directory = derivativeCacheDirectory(media.id, fingerprint, mediaRoot)
  await fs.mkdir(directory, { recursive: true })

  const written: number[] = []
  for (const width of widths) {
    const { derivative, metadata } = animatedDerivativePaths(media.id, width, mediaRoot, fingerprint)
    try {
      await fs.access(derivative)
      await fs.access(metadata)
      written.push(width)
      continue
    } catch {
    }
    const output = await sharp(input, { animated: true })
      .rotate()
      .resize({ fit: 'inside', width, withoutEnlargement: true })
      .webp({ quality: 75 })
      .toBuffer({ resolveWithObject: true })
    const outputMetadata = await sharp(output.data, { animated: true }).metadata()
    const framesPreserved =
      !inputMetadata.pages ||
      (outputMetadata.pages === inputMetadata.pages && sameTiming(outputMetadata.delay, inputMetadata.delay))
    if (outputMetadata.width !== width || !framesPreserved) {
      throw new Error(
        `Animated derivative ${width}w for media ${media.id} does not preserve its width or frame sequence`,
      )
    }
    const temporary = `${derivative}.tmp`
    await fs.writeFile(temporary, output.data)
    await fs.rename(temporary, derivative)
    await fs.writeFile(metadata, JSON.stringify({
      frames: outputMetadata.pages ?? 1,
      height: outputMetadata.pageHeight ?? outputMetadata.height,
      timing: outputMetadata.delay ?? [],
      width: output.info.width,
    }))
    written.push(width)
  }
  return widths
}

export async function readAnimatedDerivative(media: Media, width: number, mediaRoot = MEDIA_ROOT) {
  const { derivative, metadata } = animatedDerivativePaths(
    media.id,
    width,
    mediaRoot,
    mediaVersionFingerprint(media),
  )
  const [buffer, rawMetadata] = await Promise.all([
    fs.readFile(derivative),
    fs.readFile(metadata, 'utf8'),
  ])
  const expected = JSON.parse(rawMetadata) as {
    frames?: number
    height?: number
    timing?: number[]
    width?: number
  }
  const actual = await sharp(buffer, { animated: true }).metadata()
  const framesMatch = expected.frames
    ? actual.pages === expected.frames
    : true
  const timingMatches = expected.timing?.length
    ? sameTiming(actual.delay, expected.timing)
    : true
  if (
    actual.width !== width ||
    (actual.pageHeight ?? actual.height) !== expected.height ||
    !framesMatch ||
    !timingMatches
  ) {
    return undefined
  }
  return buffer
}
