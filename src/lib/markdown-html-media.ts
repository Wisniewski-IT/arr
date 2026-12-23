import { APIError, type Payload } from 'payload'

import type { Media } from '@/payload-types'

import {
  PICTURE_RE,
  SRC_ATTR_RE,
  arrMediaFilename,
  collectArrHtmlMediaFilenames,
  htmlAttrValue,
  htmlDimensionAttr,
  parsePicture,
  replaceArrHtmlImgTags,
} from './html-media'
import { isSupportedImageMedia } from './image-input'
import { findPayloadDocsInBatches } from './payload-batch'


const arrMediaFilenameFromTag = (tag: string) =>
  arrMediaFilename(htmlAttrValue(tag, SRC_ATTR_RE))

const MEDIA_PLACEHOLDER_RE = /!\[media:(\d+)\]\(\)/g

export type AuthoredImageVariant = {
  condition: string
  id: number
}

type HtmlImageLayout = {
  height?: number
  variants?: AuthoredImageVariant[]
  width?: number
}

const LAYOUT_MARKER_PREFIX = 'arr-image-layout:'

const encodeLayoutMarker = (layout: HtmlImageLayout) => {
  if (!layout.width && !layout.variants?.length) return ''
  const json = JSON.stringify(layout)
  return `${LAYOUT_MARKER_PREFIX}${Buffer.from(json, 'utf8').toString('base64url')}`
}

const decodeLayoutMarker = (text: string): HtmlImageLayout | undefined => {
  if (!text.startsWith(LAYOUT_MARKER_PREFIX)) return undefined
  try {
    const parsed = JSON.parse(Buffer.from(text.slice(LAYOUT_MARKER_PREFIX.length), 'base64url').toString('utf8')) as HtmlImageLayout
    const hasWidth = typeof parsed.width === 'number' && parsed.width > 0
    return hasWidth || parsed.variants?.length ? parsed : undefined
  } catch {
    return undefined
  }
}

const htmlImageLayout = (tag: string, media: Media): HtmlImageLayout => {
  const width = htmlDimensionAttr(tag, 'width')
  const height = htmlDimensionAttr(tag, 'height')
  const intrinsicWidth = media.intrinsicWidth ?? media.width
  const intrinsicHeight = media.intrinsicHeight ?? media.height
  if (!width && !height) return {}
  if (!intrinsicWidth || !intrinsicHeight) return { height, width }
  if (width) {
    return {
      height: Math.max(1, Math.round((Math.min(width, intrinsicWidth) * intrinsicHeight) / intrinsicWidth)),
      width: Math.min(width, intrinsicWidth),
    }
  }
  if (height) {
    return {
      height,
      width: Math.max(1, Math.min(intrinsicWidth, Math.round((height * intrinsicWidth) / intrinsicHeight))),
    }
  }
  return {}
}

const textContent = (node: Record<string, unknown>): string =>
  typeof node.text === 'string'
    ? node.text
    : Array.isArray(node.children)
      ? (node.children as Record<string, unknown>[]).map(textContent).join('')
      : ''

const isOnlyLayoutMarker = (node: Record<string, unknown>) =>
  decodeLayoutMarker(textContent(node).trim()) !== undefined

const attachLayoutToPreviousUpload = (
  children: Record<string, unknown>[],
  markerIndex: number,
  layout: HtmlImageLayout,
) => {
  for (let index = markerIndex - 1; index >= 0; index -= 1) {
    const candidate = children[index]
    if (candidate.type === 'upload') {
      candidate.fields = {
        ...(candidate.fields && typeof candidate.fields === 'object' ? candidate.fields as Record<string, unknown> : {}),
        layoutHeight: layout.height,
        layoutWidth: layout.width,
        ...(layout.variants?.length ? { variants: layout.variants } : {}),
      }
      return
    }
    if (candidate.type !== 'paragraph' || textContent(candidate).trim()) return
  }
}

// Layout metadata cannot pass through Payload's upload markdown placeholder
// syntax. The normalizer therefore writes a deterministic adjacent marker
// paragraph, which this post-pass consumes and removes after markdown
// conversion. The final Lexical document carries only structured upload
// fields - no marker text or raw HTML.
export function applyMarkdownImageLayoutMarkers<T>(content: T): T {
  const visit = (node: unknown) => {
    if (!node || typeof node !== 'object') return
    const record = node as Record<string, unknown>
    if (!Array.isArray(record.children)) return
    const children = record.children as Record<string, unknown>[]
    for (const child of children) visit(child)
    for (let index = children.length - 1; index >= 0; index -= 1) {
      const child = children[index]
      if (child.type !== 'paragraph' || !isOnlyLayoutMarker(child)) continue
      const layout = decodeLayoutMarker(textContent(child).trim())
      if (layout) attachLayoutToPreviousUpload(children, index, layout)
      children.splice(index, 1)
    }
    if (!children.length && record.type === 'paragraph') {
      record.text = ''
    }
  }
  if (content && typeof content === 'object' && 'root' in content) {
    visit((content as { root?: unknown }).root)
  }
  return content
}


export const collectMediaPlaceholderIds = (markdown: string) =>
  [...new Set(
    [...markdown.matchAll(MEDIA_PLACEHOLDER_RE)].map((match) => Number(match[1])),
  )].filter((id) => Number.isInteger(id) && id > 0)

// Convert arr-managed raw HTML image markup into Lexical upload markdown
// placeholders before markdown conversion. That gives raw HTML input the same
// populated upload node and central Figure rendering as pushed markdown image
// references; complete picture input is reduced to its fallback first. Both
// HTML file URLs and explicit media placeholders must resolve to existing
// media documents before the markdown is accepted.
export async function normalizeMarkdownHtmlImages(
  markdown: string,
  payload: Payload,
) {
  // Complete <picture> input is validated and reduced in a dedicated pre-pass:
  // the fallback img keeps the standard placeholder flow while validated
  // <source media> variants travel in the layout marker and attach to the
  // resulting upload node. Malformed input fails validation before any write.
  const pictures = [...markdown.matchAll(PICTURE_RE)]
  const parsedPictures = pictures.map((picture) => parsePicture(picture[1]))
  const invalid = parsedPictures.find((parsed) => !parsed.ok)
  if (invalid && !invalid.ok) {
    throw new APIError(`Invalid arr picture markup: ${invalid.error}`, 400)
  }
  let normalized = markdown
  const resolvedIds = new Set<number>()
  const filenames = collectArrHtmlMediaFilenames(normalized)
  if (filenames.length) {
    const docs = await findPayloadDocsInBatches<Media>(payload, {
      collection: 'media',
      depth: 0,
      overrideAccess: true,
      where: { filename: { in: filenames } },
    })
    const mediaByFilename = new Map(
      (docs as Media[]).flatMap((media) =>
        media.filename ? [[media.filename, media] as const] : [],
      ),
    )
    const missing = filenames.filter((filename) => !mediaByFilename.has(filename))
    if (missing.length) {
      throw new APIError(
        `arr media reference '${missing[0]}' does not resolve to an uploaded media document; upload the referenced file or remove the image markup`,
        400,
      )
    }
    for (let index = 0; index < pictures.length; index += 1) {
      const parsed = parsedPictures[index]
      if (!parsed.ok) continue
      const variants = parsed.sources.map((source) => {
        const filename = arrMediaFilename(source.srcset)
        const media = filename ? mediaByFilename.get(filename) : undefined
        if (!media) {
          throw new APIError(
            'arr picture source variant does not resolve to an uploaded media document; upload the referenced file or remove the source element',
            400,
          )
        }
        if (!isSupportedImageMedia(media)) {
          throw new APIError(
            `arr picture source variant for '${source.condition}' does not reference a supported content image`,
            400,
          )
        }
        resolvedIds.add(media.id)
        return { condition: source.condition, id: media.id }
      })
      const fallbackFilename = arrMediaFilenameFromTag(parsed.fallbackTag)
      const fallbackMedia = fallbackFilename ? mediaByFilename.get(fallbackFilename) : undefined
      if (fallbackMedia) {
        resolvedIds.add(fallbackMedia.id)
        const marker = encodeLayoutMarker({
          ...htmlImageLayout(parsed.fallbackTag, fallbackMedia),
          ...(variants.length ? { variants } : {}),
        })
        normalized = normalized.replace(
          pictures[index][0],
          `![media:${fallbackMedia.id}]()${marker ? `\n\n${marker}` : ''}`,
        )
      } else {
        // non-arr-managed fallback: reduce to the raw fallback tag so the
        // generic pass can validate or reject it like any other img input
        normalized = normalized.replace(pictures[index][0], parsed.fallbackTag)
      }
    }
    normalized = replaceArrHtmlImgTags(normalized, (tag, filename) => {
      const media = mediaByFilename.get(filename)
      if (!media) return undefined
      resolvedIds.add(media.id)
      const marker = encodeLayoutMarker(htmlImageLayout(tag, media))
      return `![media:${media.id}]()${marker ? `\n\n${marker}` : ''}`
    })
  }

  const ids = collectMediaPlaceholderIds(normalized)
  const idsToValidate = ids.filter((id) => !resolvedIds.has(id))
  if (idsToValidate.length) {
    const docs = await findPayloadDocsInBatches<Media>(payload, {
      collection: 'media',
      depth: 0,
      overrideAccess: true,
      where: { id: { in: idsToValidate } },
    })
    const foundIds = new Set((docs as Media[]).map((media) => media.id))
    const missingIds = idsToValidate.filter((id) => !foundIds.has(id))
    if (missingIds.length) {
      throw new APIError(
        `arr media placeholder 'media:${missingIds[0]}' does not resolve to an uploaded media document; upload the referenced file or remove the image reference`,
        400,
      )
    }
    const invalid = (docs as Media[]).find((media) => !isSupportedImageMedia(media))
    if (invalid) {
      throw new APIError(
        `arr media placeholder 'media:${invalid.id}' does not reference a supported content image; ICO is favicon-only and non-image assets cannot be used as content images`,
        400,
      )
    }
  }
  return normalized
}
