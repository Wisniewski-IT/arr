export const PICTURE_RE = /<picture\b[^>]*>([\s\S]*?)<\/picture>/gi
export const IMG_TAG_RE = /<img\b[^>]*>/gi
export const SRC_ATTR_RE = /(?:^|\s)src\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i

export const arrMediaFilename = (target: string | undefined) => {
  if (!target?.startsWith('/api/media/file/')) return undefined
  const filename = target.slice('/api/media/file/'.length).split(/[?#]/, 1)[0]
  if (!filename || filename.includes('/')) return undefined
  try {
    return decodeURIComponent(filename)
  } catch {
    return undefined
  }
}

export const htmlAttrValue = (tag: string, pattern: RegExp) => {
  const match = pattern.exec(tag)
  return match?.[1] ?? match?.[2] ?? match?.[3]
}

export const htmlDimensionAttr = (tag: string, name: 'height' | 'width') => {
  const match = new RegExp(
    String.raw`(?:^|\s)${name}\s*=\s*(?:"(\d+)"|'(\d+)'|(\d+))`,
    'i',
  ).exec(tag)
  const value = match?.[1] ?? match?.[2] ?? match?.[3]
  return value ? Number(value) : undefined
}

export const SOURCE_TAG_RE = /<source\b[^>]*>/gi
export const MEDIA_ATTR_RE = /(?:^|\s)media\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i
export const SRCSET_ATTR_RE = /(?:^|\s)srcset\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i
export const TYPE_ATTR_RE = /(?:^|\s)type\s*=/i

// Supported art-direction media conditions: orientation and width breakpoints
// in px, optionally combined with `and`. Anything else (height queries, media
// types, `or`/comma logic, unit-less or non-px widths) is outside the contract.
export const isSupportedSourceMediaCondition = (condition: string) => {
  const normalized = condition.trim()
  if (!normalized) return false
  return normalized
    .split(/\s+and\s+/i)
    .every((part) =>
      /^\(\s*(?:orientation\s*:\s*(?:portrait|landscape)|(?:min|max)-width\s*:\s*\d+px)\s*\)$/i.test(part.trim()),
    )
}

export type ParsedPictureSource = {
  condition: string
  srcset: string
}

export type ParsedPicture =
  | { error: string; ok: false }
  | {
      fallbackTag: string
      ok: true
      sources: ParsedPictureSource[]
    }

// Parse and validate a complete <picture> structure: every <source> must use
// a supported media condition and reference exactly one arr-managed local
// image; format selection belongs to arr content negotiation, so `type`
// attributes are rejected. Malformed input fails closed with an actionable
// message instead of silently dropping editorial intent.
export const parsePicture = (markup: string): ParsedPicture => {
  const imgs = [...markup.matchAll(IMG_TAG_RE)]
  if (!imgs.length) {
    return { error: 'picture markup has no fallback <img> element', ok: false }
  }
  const sources: ParsedPictureSource[] = []
  for (const sourceTag of markup.matchAll(SOURCE_TAG_RE)) {
    const tag = sourceTag[0]
    if (TYPE_ATTR_RE.test(tag)) {
      return {
        error: 'picture <source> type attributes are not supported; arr negotiates image formats at the derivative gateway — use media conditions only',
        ok: false,
      }
    }
    const media = htmlAttrValue(tag, MEDIA_ATTR_RE)
    if (!media) {
      return { error: 'picture <source> is missing a media condition', ok: false }
    }
    if (!isSupportedSourceMediaCondition(media)) {
      return {
        error: `picture <source> media condition '${media}' is not supported; use orientation or px width breakpoints combined with and`,
        ok: false,
      }
    }
    const srcset = htmlAttrValue(tag, SRCSET_ATTR_RE)
    if (!srcset) {
      return { error: 'picture <source> is missing a srcset reference', ok: false }
    }
    const entries = srcset.split(',').map((entry) => entry.trim()).filter(Boolean)
    if (entries.length !== 1 || /\s/.test(entries[0])) {
      return {
        error: 'picture <source> srcset must reference exactly one arr-managed image without width or density descriptors; arr generates responsive candidates itself',
        ok: false,
      }
    }
    if (!arrMediaFilename(entries[0])) {
      return {
        error: `picture <source> srcset '${entries[0]}' is not an arr-managed local media reference`,
        ok: false,
      }
    }
    sources.push({ condition: media.trim(), srcset: entries[0] })
  }
  return { fallbackTag: imgs[imgs.length - 1][0], ok: true, sources }
}

export const collectArrHtmlMediaFilenames = (markdown: string) => {
  const filenames = new Set<string>()
  const scanImg = (tag: string) => {
    const filename = arrMediaFilename(htmlAttrValue(tag, SRC_ATTR_RE))
    if (filename) filenames.add(filename)
  }
  const scanSource = (tag: string) => {
    const srcset = htmlAttrValue(tag, SRCSET_ATTR_RE)
    if (!srcset) return
    for (const entry of srcset.split(',')) {
      const url = entry.trim().split(/\s+/, 1)[0]
      const filename = arrMediaFilename(url)
      if (filename) filenames.add(filename)
    }
  }
  for (const picture of markdown.matchAll(PICTURE_RE)) {
    for (const img of picture[1].matchAll(IMG_TAG_RE)) scanImg(img[0])
    for (const source of picture[1].matchAll(SOURCE_TAG_RE)) scanSource(source[0])
  }
  for (const img of markdown.matchAll(IMG_TAG_RE)) scanImg(img[0])
  return [...filenames]
}

// First-phase picture normalization: discard author-supplied source selection
// and keep the mandatory arr-managed fallback img for arr's own responsive
// rendering pipeline. Incomplete markup is rejected by input validation and
// is left untouched here.
export const replacePictureWithFallbackImg = (markdown: string) =>
  markdown.replace(PICTURE_RE, (match, inner: string) =>
    [...inner.matchAll(IMG_TAG_RE)].at(-1)?.[0] ?? match,
  )

export const replaceArrHtmlImgTags = (
  markdown: string,
  replacement: (tag: string, filename: string) => string | undefined,
) =>
  markdown.replace(IMG_TAG_RE, (tag) => {
    const filename = arrMediaFilename(htmlAttrValue(tag, SRC_ATTR_RE))
    return (filename && replacement(tag, filename)) || tag
  })
