const MARKDOWN_IMAGE_RE = /!\[[^\]]*\]\(([^)\n]+)\)/g
const HTML_TAG_RE = /<(img|picture|source|video|section|div)\b[^>]*>/gi
const ATTR_RE = /(?:^|\s)(src|srcset|poster|data-background-image|data-background-video)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/gi
const PICTURE_TAG_RE = /<picture\b[^>]*>/gi
const CSS_URL_RE = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"'\s]+))\s*\)/gi

const stripDelimiters = (target: string) => {
  const first = target.trim().split(/\s+/)[0] ?? ''
  return first.replace(/^</, '').replace(/>$/, '')
}

export const isArrManagedImageReference = (target: string) =>
  /^media:\d+$/.test(target) || target.startsWith('/api/media/file/')

const lineNumberAt = (text: string, index: number) =>
  text.slice(0, index).split('\n').length

export type MarkdownImageInputError = {
  line: number
  message: string
  target: string
  transport?: string
}

const invalidReference = (target: string) =>
  target !== '' && !isArrManagedImageReference(target)

const structuralError = (
  errors: MarkdownImageInputError[],
  markdown: string,
  index: number,
  message: string,
) => {
  errors.push({
    line: lineNumberAt(markdown, index),
    message,
    target: '<picture>',
  })
}

export function findMarkdownPictureStructureErrors(markdown: string): MarkdownImageInputError[] {
  const errors: MarkdownImageInputError[] = []
  for (const open of markdown.matchAll(PICTURE_TAG_RE)) {
    const openEnd = (open.index ?? 0) + open[0].length
    const closeIndex = markdown.toLowerCase().indexOf('</picture>', openEnd)
    if (closeIndex < 0) {
      structuralError(
        errors,
        markdown,
        open.index ?? 0,
        'Malformed <picture> input: missing closing </picture>; provide a complete picture element with a fallback <img src="/api/media/file/...">',
      )
      continue
    }
    const inner = markdown.slice(openEnd, closeIndex)
    const imgs = [...inner.matchAll(/<img\b[^>]*>/gi)]
    const fallbackMatch = imgs.length === 1 ? imgs[0] : undefined
    const fallback = fallbackMatch?.[0]
    const srcMatch = fallback && /(?:^|\s)src\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(fallback)
    const src = srcMatch?.[1] ?? srcMatch?.[2] ?? srcMatch?.[3]
    const nestedPicture = /<picture\b/i.test(inner)
    let childrenValid = false
    if (fallbackMatch && fallback) {
      const before = inner.slice(0, fallbackMatch.index ?? 0)
      const after = inner.slice((fallbackMatch.index ?? 0) + fallback.length)
      let rest = before.trim()
      while (rest.startsWith('<source')) {
        const end = rest.indexOf('>')
        if (end < 0) break
        rest = rest.slice(end + 1).trim()
      }
      childrenValid = !nestedPicture && rest === '' && after.trim() === ''
    }
    if (!fallback || !src || !isArrManagedImageReference(src) || !childrenValid) {
      structuralError(
        errors,
        markdown,
        open.index ?? 0,
        'Unsupported <picture> input: use zero or more <source> children followed by exactly one arr-managed fallback <img src="/api/media/file/...">, with no nested <picture>; arr renders the fallback through its responsive image contract and ignores author-supplied source selection in this phase',
      )
    }
  }
  const closeCount = markdown.match(/<\/picture\s*>/gi)?.length ?? 0
  const openCount = [...markdown.matchAll(PICTURE_TAG_RE)].length
  if (closeCount > openCount) {
    structuralError(
      errors,
      markdown,
      markdown.toLowerCase().indexOf('</picture>'),
      'Malformed <picture> input: closing tag without a matching opening tag',
    )
  }
  return errors
}

export function findMarkdownImageInputErrors(markdown: string): MarkdownImageInputError[] {
  const errors: MarkdownImageInputError[] = []
  const add = (target: string, index: number, transport: string) => {
    const normalized = stripDelimiters(target)
    if (invalidReference(normalized)) {
      errors.push({
        line: lineNumberAt(markdown, index),
        message: `${transport} image reference '${normalized}' is external or not arr-managed; use a local repository image so it can be uploaded as arr media`,
        target: normalized,
        transport,
      })
    }
  }

  for (const match of markdown.matchAll(MARKDOWN_IMAGE_RE)) {
    add(match[1] ?? '', match.index ?? 0, 'Markdown')
  }

  for (const tag of markdown.matchAll(HTML_TAG_RE)) {
    const markup = tag[0]
    for (const attr of markup.matchAll(ATTR_RE)) {
      const value = attr[3] ?? attr[4] ?? attr[5] ?? ''
      const baseIndex = (tag.index ?? 0) + (attr.index ?? 0)
      if ((attr[1] ?? '').toLowerCase() === 'srcset') {
        for (const candidate of value.split(',')) {
          add(candidate.trim().split(/\s+/, 1)[0] ?? '', baseIndex, 'HTML srcset')
        }
      } else {
        add(value, baseIndex, 'HTML')
      }
    }
  }

  for (const match of markdown.matchAll(CSS_URL_RE)) {
    add(match[1] ?? match[2] ?? match[3] ?? '', match.index ?? 0, 'CSS url()')
  }
  return [...findMarkdownPictureStructureErrors(markdown), ...errors]
}

export function markdownImageInputErrorMessage(markdown: string): string | undefined {
  const errors = findMarkdownImageInputErrors(markdown)
  if (!errors.length) {
    return undefined
  }
  return errors
    .slice(0, 5)
    .map((error) => `line ${error.line}: ${error.message}`)
    .join('; ')
}
