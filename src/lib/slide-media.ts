import config from '@/payload.config'
import type { Media } from '@/payload-types'

import { slideImageDescriptor, type ResponsiveImageDescriptor } from './media'
import { getPayload } from './payload'
import { sanitizeMarkdownRawHtml } from './raw-html-sanitize'
import { findPayloadDocsInBatches } from './payload-batch'

import {
  IMG_TAG_RE,
  PICTURE_RE,
  SRC_ATTR_RE,
  arrMediaFilename,
  collectArrHtmlMediaFilenames,
  htmlAttrValue,
  htmlDimensionAttr,
  parsePicture,
} from './html-media'

const SLIDE_MEDIA_RE = /!\[media:(\d+)\]\(\)/g

const escapeAttribute = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

export const imageDescriptorHtml = (
  descriptor: ResponsiveImageDescriptor,
  alt: string,
  className?: string,
) => {
  const attrs = [
    `src="${escapeAttribute(descriptor.src)}"`,
    `alt="${escapeAttribute(alt)}"`,
  ]
  if (className) attrs.push(`class="${escapeAttribute(className)}"`)
  if (descriptor.width) attrs.push(`width="${descriptor.width}"`)
  if (descriptor.height) attrs.push(`height="${descriptor.height}"`)
  if (descriptor.srcSet) attrs.push(`srcset="${escapeAttribute(descriptor.srcSet)}"`)
  if (descriptor.sizes) attrs.push(`sizes="${escapeAttribute(descriptor.sizes)}"`)
  if (descriptor.loading) attrs.push(`loading="${descriptor.loading}"`)
  if (descriptor.fetchPriority) attrs.push(`fetchpriority="${descriptor.fetchPriority}"`)
  const img = `<img ${attrs.join(' ')}>`
  if (!descriptor.sources?.length) return img
  const sources = descriptor.sources
    .map((source) => {
      const sourceAttrs = []
      if (source.media) sourceAttrs.push(`media="${escapeAttribute(source.media)}"`)
      if (source.sizes) sourceAttrs.push(`sizes="${escapeAttribute(source.sizes)}"`)
      if (source.type) sourceAttrs.push(`type="${escapeAttribute(source.type)}"`)
      sourceAttrs.push(`srcset="${escapeAttribute(source.srcSet)}"`)
      return `<source ${sourceAttrs.join(' ')}>`
    })
    .join('')
  return `<picture>${sources}${img}</picture>`
}


type SlideLayout = {
  height?: number
  width?: number
}

const slideLayout = (tag: string, media: Media): SlideLayout => {
  const intrinsicWidth = media.intrinsicWidth ?? media.width
  const intrinsicHeight = media.intrinsicHeight ?? media.height
  const width = htmlDimensionAttr(tag, 'width')
  const height = htmlDimensionAttr(tag, 'height')
  if (!width && !height) return {}
  if (!intrinsicWidth || !intrinsicHeight) return { height, width }
  if (width) {
    return {
      height: Math.max(1, Math.round((width * intrinsicHeight) / intrinsicWidth)),
      width,
    }
  }
  if (height) {
    return {
      height,
      width: Math.max(1, Math.round((height * intrinsicWidth) / intrinsicHeight)),
    }
  }
  return {}
}

export const slideLaidOutDescriptor = (media: Media, layout: SlideLayout = {}, slideWidth = 960) => {
  const descriptor = slideImageDescriptor(media, slideWidth)
  if (!descriptor) return undefined
  if (!layout.width) return descriptor
  const sizes = `(min-width: 60rem) ${Math.max(1, Math.round(((layout.width / 2) / slideWidth) * 912))}px, calc((100vw - 48px) * ${Number(((layout.width / 2) / slideWidth).toFixed(6))})`
  return {
    ...descriptor,
    height: layout.height ?? descriptor.height,
    sizes,
    sources: descriptor.sources?.map((source) => ({ ...source, sizes })),
    width: layout.width,
  }
}

export const mediaSlideHtml = (media: Media, layout: SlideLayout = {}, slideWidth = 960) => {
  const laidOut = slideLaidOutDescriptor(media, layout, slideWidth)
  if (!laidOut) return undefined
  return imageDescriptorHtml(laidOut, media.alt ?? '')
}



// Replace supported complete <picture> input by its fallback <img>, then
// normalize arr-managed fallback/plain imgs into controlled responsive
// markup. Non-arr input is rejected at the push boundary and left untouched
// here so malformed legacy content remains visible rather than silently
// rewritten.
export const replaceArrHtmlMedia = (markdown: string, docs: Media[], slideWidth = 960) => {
  const mediaByFilename = new Map(
    docs.flatMap((media) => media.filename ? [[media.filename, media] as const] : []),
  )
  const normalizeImg = (tag: string) => {
    const filename = arrMediaFilename(htmlAttrValue(tag, SRC_ATTR_RE))
    const media = filename ? mediaByFilename.get(filename) : undefined
    if (!media) return tag
    return mediaSlideHtml(media, slideLayout(tag, media), slideWidth) ?? tag
  }
  const normalizePicture = (markup: string) => {
    const parsed = parsePicture(markup)
    if (!parsed.ok) return markup
    const fallbackFilename = arrMediaFilename(htmlAttrValue(parsed.fallbackTag, SRC_ATTR_RE))
    const fallbackMedia = fallbackFilename ? mediaByFilename.get(fallbackFilename) : undefined
    if (!fallbackMedia) return normalizeImg(parsed.fallbackTag)
    const descriptor = slideLaidOutDescriptor(fallbackMedia, slideLayout(parsed.fallbackTag, fallbackMedia), slideWidth)
    if (!descriptor) return markup
    const authoredSources = parsed.sources.flatMap((source) => {
      const filename = arrMediaFilename(source.srcset)
      const variantMedia = filename ? mediaByFilename.get(filename) : undefined
      if (!variantMedia) return []
      const variantDescriptor = slideImageDescriptor(variantMedia, slideWidth)
      if (!variantDescriptor?.srcSet) return []
      return [{
        media: source.condition,
        sizes: variantDescriptor.sizes,
        srcSet: variantDescriptor.srcSet,
      }]
    })
    // validated authored variants come first; the automatic orientation
    // source is suppressed when an authored condition covers its orientation
    const overridden = new Set(
      authoredSources.flatMap((source) =>
        [...(source.media ?? '').matchAll(/orientation\s*:\s*(portrait|landscape)/gi)]
          .map((match) => match[1]),
      ),
    )
    const automaticSources = (descriptor.sources ?? []).filter((source) => {
      const orientation = /orientation\s*:\s*(portrait|landscape)/i.exec(source.media ?? '')?.[1]
      return !orientation || !overridden.has(orientation)
    })
    return imageDescriptorHtml(
      { ...descriptor, sources: [...authoredSources, ...automaticSources] },
      fallbackMedia.alt ?? '',
    )
  }
  return markdown
    .replace(PICTURE_RE, (markup) => normalizePicture(markup))
    .replace(IMG_TAG_RE, (tag) => normalizeImg(tag))
}

export const replaceSlideMediaMarkdown = (markdown: string, docs: Media[], slideWidth = 960) => {
  const mediaById = new Map(docs.map((media) => [media.id, media]))
  return markdown.replace(SLIDE_MEDIA_RE, (match, idText) => {
    const media = mediaById.get(Number(idText))
    return (media && mediaSlideHtml(media, {}, slideWidth)) || match
  })
}


const replaceBareMediaReferences = (markdown: string, docs: Media[]) => {
  const mediaById = new Map(docs.map((media) => [media.id, media]))
  return markdown.replace(/media:([0-9]+)/g, (match, idText) => {
    const media = mediaById.get(Number(idText))
    return media?.url ?? match
  })
}

const INITIAL_HORIZONTAL_SPLIT_RE = /\r?\n---\r?\n/

export const prioritizeInitialSlideMedia = (markdown: string) => {
  const split = INITIAL_HORIZONTAL_SPLIT_RE.exec(markdown)
  const initialEnd = split?.index ?? markdown.length
  const initial = markdown.slice(0, initialEnd)
  const imageIndex = initial.indexOf('<img ')
  if (imageIndex < 0) return markdown
  const imageEnd = initial.indexOf('>', imageIndex)
  if (imageEnd < 0) return markdown
  const tag = initial
    .slice(imageIndex, imageEnd + 1)
    .replace('loading="lazy"', 'loading="eager"')
    .replace('fetchpriority="auto"', 'fetchpriority="high"')
  return markdown.slice(0, imageIndex) + tag + markdown.slice(imageEnd + 1)
}

// Resolve pushed `![media:<id>]()` slide placeholders in one batched query.
// The replacement is controlled arr img markup rather than author HTML; the
// reveal markdown plugin passes the resulting tag through into the deck.
export async function resolveSlideMediaMarkdown(inputMarkdown: string, { slideWidth = 960 }: { slideWidth?: number } = {}) {
  const markdown = sanitizeMarkdownRawHtml(inputMarkdown)
  const ids = [...new Set([
    ...[...markdown.matchAll(SLIDE_MEDIA_RE)].map((match) => Number(match[1])),
    ...[...markdown.matchAll(/media:([0-9]+)/g)].map((match) => Number(match[1])),
  ])].filter((id) => Number.isInteger(id) && id > 0)
  const filenames = collectArrHtmlMediaFilenames(markdown)
  if (!ids.length && !filenames.length) return markdown
  const payload = await getPayload({ config: await config })
  const lookups = await findPayloadDocsInBatches<Media>(payload, {
    collection: 'media',
    depth: 0,
    overrideAccess: true,
    where: {
      or: [
        ...(ids.length ? [{ id: { in: ids } }] : []),
        ...(filenames.length ? [{ filename: { in: filenames } }] : []),
      ],
    },
  })
  return prioritizeInitialSlideMedia(replaceBareMediaReferences(replaceArrHtmlMedia(
    replaceSlideMediaMarkdown(markdown, lookups, slideWidth),
    lookups,
    slideWidth,
  ), lookups))
}
