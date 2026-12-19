import fs from 'fs/promises'
import path from 'path'

import sharp from 'sharp'

import type { Media } from '@/payload-types'

import { mediaFilePath, mediaVersionFingerprint } from './animated-derivatives'
import { logoCandidateWidths } from './logo-widths'

const MEDIA_ROOT = path.resolve('media')

export const logoDerivativePath = (
  id: number,
  width: number,
  mediaRoot = MEDIA_ROOT,
  fingerprint = '',
) =>
  path.join(mediaRoot, '.arr-image-cache', String(id), fingerprint, `logo-${width}.webp`)

export async function writeLogoDerivatives(media: Media, mediaRoot = MEDIA_ROOT) {
  if (!media.filename) return []
  const widths = logoCandidateWidths(media)
  if (!widths.length) return []
  const inputPath = mediaFilePath(media.filename, mediaRoot)
  if (!inputPath) throw new Error(`Invalid logo media filename '${media.filename}'`)
  const input = await fs.readFile(inputPath)
  const animated = media.animationState === 'animated'
  const inputMetadata = await sharp(input, { animated }).metadata()
  const fingerprint = mediaVersionFingerprint(media)
  const directory = path.dirname(logoDerivativePath(media.id, widths[0], mediaRoot, fingerprint))
  await fs.mkdir(directory, { recursive: true })
  const written: number[] = []
  for (const width of widths) {
    const outputPath = logoDerivativePath(media.id, width, mediaRoot, fingerprint)
    try {
      await fs.access(outputPath)
      written.push(width)
      continue
    } catch {
    }
    const output = await sharp(input, { animated })
      .rotate()
      .resize({ fit: 'inside', width, withoutEnlargement: true })
      .webp({ quality: 75 })
      .toBuffer()
    const outputMetadata = await sharp(output, { animated }).metadata()
    if (
      outputMetadata.width !== width ||
      (animated && inputMetadata.pages && outputMetadata.pages !== inputMetadata.pages)
    ) {
      throw new Error(`Logo derivative ${width}w for media ${media.id} is not truthful`)
    }
    const temporary = `${outputPath}.tmp`
    await fs.writeFile(temporary, output)
    await fs.rename(temporary, outputPath)
    written.push(width)
  }
  return written
}

export async function readLogoDerivative(media: Media, width: number, mediaRoot = MEDIA_ROOT) {
  if (!logoCandidateWidths(media).includes(width)) return undefined
  try {
    return await fs.readFile(
      logoDerivativePath(media.id, width, mediaRoot, mediaVersionFingerprint(media)),
    )
  } catch {
    return undefined
  }
}
