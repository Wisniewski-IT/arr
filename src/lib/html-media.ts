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

export const collectArrHtmlMediaFilenames = (markdown: string) => {
  const filenames = new Set<string>()
  const scanImg = (tag: string) => {
    const filename = arrMediaFilename(htmlAttrValue(tag, SRC_ATTR_RE))
    if (filename) filenames.add(filename)
  }
  for (const picture of markdown.matchAll(PICTURE_RE)) {
    for (const img of picture[1].matchAll(IMG_TAG_RE)) scanImg(img[0])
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
