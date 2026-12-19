const FENCED_OR_INLINE_CODE_RE = /(```[\s\S]*?(?:```|$)|`[^`\n]*`)/g
const DANGEROUS_PAIR_RE = /<(script|iframe|object|embed|svg|math|form|input|button|textarea|select|link|meta|base)\b[\s\S]*?<\/\1\s*>/gi
const DANGEROUS_TAG_RE = /<\/?(?:script|iframe|object|embed|svg|math|form|input|button|textarea|select|link|meta|base)\b[^>]*>/gi
const HTML_TAG_RE = /<[a-zA-Z][^<>]*>/g
const EVENT_ATTR_RE = /\s+on[a-zA-Z][a-zA-Z0-9_-]*\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/g
const SRCDOC_ATTR_RE = /\s+srcdoc\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi
const URL_ATTR_RE = /\s+(?:href|src|xlink:href|action|formaction)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi

const unsafeUrlValue = (value: string) => {
  const unquoted = value.replace(/^['"]|['"]$/g, '').replace(/[\s\x00-\x1f]+/g, '').toLowerCase()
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
