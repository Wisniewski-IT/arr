import { fromMarkdown } from 'mdast-util-from-markdown'
import { parse, Tokenizer, type ParserError, type Token } from 'parse5'
import type { Nodes } from 'mdast'
import { marked } from 'marked'

const DANGEROUS_TAGS = new Set([
  'script',
  'iframe',
  'frame',
  'frameset',
  'object',
  'applet',
  'embed',
  'svg',
  'math',
  'form',
  'input',
  'button',
  'textarea',
  'select',
  'link',
  'meta',
  'base',
  'style',
])
const VOID_DANGEROUS_TAGS = new Set(['embed', 'frame', 'input', 'link', 'meta', 'base'])
const URL_ATTRIBUTES = new Set(['href', 'src', 'xlink:href', 'action', 'formaction'])

type HtmlEvent =
  | { end: boolean; kind: 'tag'; token: Token.TagToken }
  | { kind: 'comment'; token: Token.CommentToken }

const collectTagEvents = (input: string) => {
  const events: HtmlEvent[] = []
  const parseErrors: ParserError[] = []
  const tokenizer = new Tokenizer({ sourceCodeLocationInfo: true }, {
    onComment: (token) => {
      events.push({ kind: 'comment', token })
    },
    onDoctype: () => undefined,
    onStartTag: (token) => {
      events.push({ end: false, kind: 'tag', token })
    },
    onEndTag: (token) => {
      events.push({ end: true, kind: 'tag', token })
    },
    onEof: () => undefined,
    onCharacter: () => undefined,
    onNullCharacter: () => undefined,
    onWhitespaceCharacter: () => undefined,
    onParseError: (error) => {
      parseErrors.push(error)
    },
  })
  tokenizer.write(input, true)
  return { events, parseErrors }
}

const unsafeUrlValue = (value: string) => {
  const normalized = value
    .replace(/[\s\x00-\x1f]+/g, '')
    .toLowerCase()
  return normalized.startsWith('javascript:') ||
    normalized.startsWith('vbscript:') ||
    normalized.startsWith('data:')
}

const unsafeAttribute = (name: string, value: string) => {
  const normalizedName = name.toLowerCase()
  return normalizedName.startsWith('on') ||
    normalizedName === 'srcdoc' ||
    normalizedName === 'data-background-iframe' ||
    normalizedName === 'data-preview-link' ||
    (URL_ATTRIBUTES.has(normalizedName) && unsafeUrlValue(value))
}

const REVEAL_COMMENT_ATTRIBUTE_RE = /([^\s"=]+?)="([^"]+?)"|(data-[^\s"=]+?)(?=["\s])/g
const REVEAL_COMMENT_DIRECTIVE_RE = /(\.(?:element|slide):\s*)([^\r\n]*)/g

const sanitizeRevealComment = (data: string) =>
  data.replace(REVEAL_COMMENT_DIRECTIVE_RE, (_directive, prefix: string, attributes: string) =>
    prefix + attributes.replace(REVEAL_COMMENT_ATTRIBUTE_RE, (attribute, name: string | undefined, value: string | undefined, dataName: string | undefined) =>
      unsafeAttribute(name ?? dataName ?? '', value ?? '') ? '' : attribute))

const escapeAttribute = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

const sanitizeTag = (rawTag: string, token: Token.TagToken, forceRebuild: boolean) => {
  if (!forceRebuild && !token.attrs.some((attribute) => unsafeAttribute(attribute.name, attribute.value))) return rawTag
  const attrs = token.attrs
    .filter((attribute) => !unsafeAttribute(attribute.name, attribute.value))
    .map((attribute) => ` ${attribute.name}="${escapeAttribute(attribute.value)}"`)
    .join('')
  return `<${token.tagName}${attrs}${token.selfClosing ? '/' : ''}>`
}

const sanitizeFragment = (fragment: string) => {
  let output = ''
  let cursor = 0
  let skippingTag: string | undefined
  let skippingDepth = 0

  const { events, parseErrors } = collectTagEvents(fragment)

  for (const event of events) {
    const location = event.token.location
    if (!location) continue
    if (event.kind === 'comment') {
      if (!skippingTag) {
        output += fragment.slice(cursor, location.startOffset)
        const comment = sanitizeRevealComment(event.token.data)
        output += comment === event.token.data
          ? fragment.slice(location.startOffset, location.endOffset)
          : `<!--${comment}-->`
        cursor = location.endOffset
      }
      continue
    }

    const tagName = event.token.tagName

    if (skippingTag) {
      if (!event.end && tagName === skippingTag) skippingDepth += 1
      if (event.end && tagName === skippingTag) {
        skippingDepth -= 1
        if (skippingDepth === 0) {
          skippingTag = undefined
          cursor = location.endOffset
        }
      }
      continue
    }

    output += fragment.slice(cursor, location.startOffset)
    if (DANGEROUS_TAGS.has(tagName)) {
      if (!event.end && !VOID_DANGEROUS_TAGS.has(tagName)) {
        skippingTag = tagName
        skippingDepth = 1
      }
    } else if (!event.end) {
      const hasDuplicateAttribute = parseErrors.some((error) =>
        error.code === 'duplicate-attribute' &&
        error.startOffset >= location.startOffset &&
        error.endOffset <= location.endOffset)
      output += sanitizeTag(
        fragment.slice(location.startOffset, location.endOffset),
        event.token,
        hasDuplicateAttribute,
      )
    } else {
      output += fragment.slice(location.startOffset, location.endOffset)
    }
    cursor = location.endOffset
  }

  if (!skippingTag) output += fragment.slice(cursor)
  return output
}

type SourceRange = {
  end: number
  start: number
}

const nodeRange = (node: Nodes): SourceRange | undefined => {
  const start = node.position?.start.offset
  const end = node.position?.end.offset
  return typeof start === 'number' && typeof end === 'number' ? { end, start } : undefined
}

const closedFence = (markdown: string, range: SourceRange) => {
  const raw = markdown.slice(range.start, range.end)
  const opening = /^ {0,3}(`{3,}|~{3,})/.exec(raw)
  if (!opening) return true
  const fence = opening[1]
  const lastLine = raw.slice(Math.max(raw.lastIndexOf('\n'), raw.lastIndexOf('\r')) + 1)
  const compact = lastLine.replace(/^[ \t>]+/, '').replace(/[ \t]+$/, '')
  return compact.length >= fence.length && [...compact].every((character) => character === fence[0])
}

type RenderedNode = {
  attrs?: Token.Attribute[]
  childNodes?: RenderedNode[]
  data?: string
  nodeName?: string
  tagName?: string
}

const unsafeRenderedNode = (node: RenderedNode): boolean => {
  if (node.tagName && DANGEROUS_TAGS.has(node.tagName)) return true
  if (node.attrs?.some((attribute) => unsafeAttribute(attribute.name, attribute.value))) return true
  if (node.nodeName === '#comment' && sanitizeRevealComment(node.data ?? '') !== node.data) return true
  return node.childNodes?.some(unsafeRenderedNode) ?? false
}

const MARKDOWN_NEUTRAL_ENTITIES: Record<string, string> = {
  '!': '&#33;',
  '&': '&amp;',
  '(': '&#40;',
  ')': '&#41;',
  '<': '&lt;',
  '>': '&gt;',
  '[': '&#91;',
  ']': '&#93;',
  '`': '&#96;',
  '~': '&#126;',
}

const neutralizeMarkdown = (markdown: string) =>
  markdown.replace(/[&<>!\[\]()`~]/g, (character) => MARKDOWN_NEUTRAL_ENTITIES[character])

const LINE_NUMBER_RE = /\[\s*((\d*):)?\s*([\s\d,|-]*)\]/
const CODE_ESCAPES: Record<string, string> = {
  '"': '&quot;',
  '&': '&amp;',
  "'": '&#39;',
  '<': '&lt;',
  '>': '&gt;',
}

const escapeCode = (code: string) => code.replace(/([&<>'"])/g, (character) => CODE_ESCAPES[character])

const revealMarkedRenderer = new marked.Renderer()
revealMarkedRenderer.code = (code, infostring) => {
  let language = String(infostring ?? '')
  let lineNumbers = ''
  let lineStart = ''
  if (LINE_NUMBER_RE.test(language)) {
    const start = language.match(LINE_NUMBER_RE)?.[2]
    if (start) lineStart = `data-ln-start-from="${start.trim()}"`
    const lines = language.match(LINE_NUMBER_RE)?.[3]?.trim() ?? ''
    lineNumbers = `data-line-numbers="${lines}"`
    language = language.replace(LINE_NUMBER_RE, '').trim()
  }
  return `<pre><code ${lineNumbers} ${lineStart} class="${language}">${escapeCode(code)}</code></pre>`
}
marked.setOptions({ renderer: revealMarkedRenderer })

const unsafeRenderedMarkdown = (markdown: string) =>
  unsafeRenderedNode(parse(marked(markdown)) as unknown as RenderedNode)

const collectMarkdownCodeRanges = (markdown: string, includeInlineCode: boolean) => {
  const ranges: SourceRange[] = []
  const visit = (node: Nodes) => {
    if ((node.type === 'code' && node.value.length > 0) || (includeInlineCode && node.type === 'inlineCode')) {
      const range = nodeRange(node)
      if (range && (node.type === 'inlineCode' || closedFence(markdown, range))) ranges.push(range)
    }
    if ('children' in node) node.children.forEach((child) => visit(child as Nodes))
  }
  visit(fromMarkdown(markdown))
  return ranges.sort((a, b) => a.start - b.start)
}

// Conservative baseline sanitization for author-supplied raw HTML embedded in
// markdown. Markdown code spans/fences are left untouched; supported image,
// picture, section, video and reveal attributes survive so the image pipeline
// can validate or normalize them afterwards. HTML tags are interpreted with
// the parse5 tokenizer so quoted attribute delimiters match browser parsing.
const sanitizeMarkdownRawHtmlOnce = (markdown: string, includeInlineCode: boolean) => {
  let output = ''
  let cursor = 0
  for (const range of collectMarkdownCodeRanges(markdown, includeInlineCode)) {
    if (range.start < cursor) continue
    output += sanitizeFragment(markdown.slice(cursor, range.start))
    output += markdown.slice(range.start, range.end)
    cursor = range.end
  }
  output += sanitizeFragment(markdown.slice(cursor))
  return output
}

const sanitizeMarkdownRawHtmlFixedPoint = (markdown: string, includeInlineCode: boolean) => {
  let current = markdown
  for (let iteration = 0; iteration < 8; iteration += 1) {
    const next = sanitizeMarkdownRawHtmlOnce(current, includeInlineCode)
    if (next === current) return next
    current = next
  }
  return undefined
}

export const sanitizeMarkdownRawHtml = (markdown: string) => {
  try {
    for (const includeInlineCode of [true, false]) {
      const sanitized = sanitizeMarkdownRawHtmlFixedPoint(markdown, includeInlineCode)
      if (sanitized !== undefined && !unsafeRenderedMarkdown(sanitized)) return sanitized
    }
  } catch {
    return neutralizeMarkdown(markdown)
  }
  return neutralizeMarkdown(markdown)
}
