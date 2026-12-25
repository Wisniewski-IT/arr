const FENCED_OR_INLINE_CODE_RE = /(```[\s\S]*?(?:```|$)|`[^`\n]*`)/g
const DANGEROUS_PAIR_RE = /<(script|iframe|object|embed|svg|math|form|input|button|textarea|select|link|meta|base)\b[\s\S]*?<\/\1\s*>/gi
const DANGEROUS_TAG_RE = /<\/?(?:script|iframe|object|embed|svg|math|form|input|button|textarea|select|link|meta|base)\b[^>]*>/gi
const HTML_TAG_RE = /<[a-zA-Z][^<>]*>/g
const EVENT_ATTR_RE = /\s+on[a-zA-Z][a-zA-Z0-9_-]*\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/g
const SRCDOC_ATTR_RE = /\s+srcdoc\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi
const URL_ATTR_RE = /\s+(?:href|src|xlink:href|action|formaction)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi

const decodeCodePoint = (codePoint: number) => {
  try {
    return String.fromCodePoint(codePoint)
  } catch {
    return ''
  }
}

// The browser decodes character references inside attribute values before
// the URL scheme is interpreted, so the scheme check must decode them too.
// Numeric references are decoded with optional trailing semicolon (browsers
// decode both forms); named references are limited to the entities that
// affect URL scheme parsing and require the semicolon, matching the HTML
// tokenizer. Case-sensitive on purpose: entity names are case-sensitive.
const decodeUrlEntities = (value: string) =>
  value
    .replace(/&#x([0-9a-f]+);?/gi, (_match, hex: string) => decodeCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#([0-9]+);?/g, (_match, dec: string) => decodeCodePoint(Number.parseInt(dec, 10)))
    .replace(/&(colon|Tab|NewLine);/g, (_match, name: string) =>
      ({ NewLine: '\n', Tab: '\t', colon: ':' })[name] ?? '')

const unsafeUrlValue = (value: string) => {
  const unquoted = decodeUrlEntities(value.replace(/^['"]|['"]$/g, ''))
    .replace(/[\s\x00-\x1f]+/g, '')
    .toLowerCase()
  return unquoted.startsWith('javascript:') ||
    unquoted.startsWith('vbscript:') ||
    unquoted.startsWith('data:')
}

const sanitizeTag = (tag: string) =>
  tag
    .replace(EVENT_ATTR_RE, '')
    .replace(SRCDOC_ATTR_RE, '')
    .replace(URL_ATTR_RE, (attribute, value: string) => unsafeUrlValue(value) ? '' : attribute)

const sanitizeFragment = (fragment: string) =>
  fragment
    .replace(DANGEROUS_PAIR_RE, '')
    .replace(DANGEROUS_TAG_RE, '')
    .replace(HTML_TAG_RE, sanitizeTag)

// Conservative baseline sanitization for author-supplied raw HTML embedded in
// markdown. Markdown code spans/fences are left untouched; supported image,
// picture, section, video and reveal attributes survive so the image pipeline
// can validate or normalize them afterwards.
export const sanitizeMarkdownRawHtml = (markdown: string) =>
  markdown
    .split(FENCED_OR_INLINE_CODE_RE)
    .map((part) => part.startsWith('`') ? part : sanitizeFragment(part))
    .join('')
