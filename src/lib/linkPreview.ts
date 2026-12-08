import { type Where } from 'payload'

import type { Page, Post } from '@/payload-types'
import config from '@/payload.config'

// Preview source for `{preview}` link attributes (markdownAttributes.ts):
// an internal href (/path or /path#fragment) resolves against the linked
// page/post. A fragment selects the section under the heading carrying
// that {#anchor} id — headline is the heading text, body the text up to
// the next heading. Without a fragment the doc's meta description (posts:
// excerpt first) is the body, its title the headline.
import { getPayload } from '@/lib/payload'
const PREVIEW_MAX = 320

type LexNode = {
  children?: LexNode[]
  id?: unknown
  text?: unknown
  type?: string
}

const nodeText = (node: LexNode): string =>
  typeof node.text === 'string'
    ? node.text
    : (node.children ?? []).map(nodeText).join('')

const truncate = (text: string) =>
  text.length <= PREVIEW_MAX
    ? text
    : `${text.slice(0, PREVIEW_MAX).trimEnd()}…`

export type LinkPreview = { headline?: string; text: string }

// The doc-to-preview extraction is pure in-memory — shared by the single
// resolver and the batch path, so fragment handling cannot drift apart.
const previewFromDoc = (
  found: Page | Post,
  fragment: string,
): LinkPreview | undefined => {
  const children =
    (found.content as { root?: { children?: LexNode[] } } | null | undefined)
      ?.root?.children ?? []
  if (fragment) {
    const start = children.findIndex(
      (n) => n.type === 'heading' && n.id === fragment,
    )
    if (start < 0) {
      return undefined
    }
    const parts: string[] = []
    for (const node of children.slice(start + 1)) {
      if (node.type === 'heading') {
        break
      }
      const text = nodeText(node).trim()
      if (text) {
        parts.push(text)
      }
    }
    if (!parts.length) {
      return undefined
    }
    const headline = nodeText(children[start]!).trim()
    return {
      headline: headline || undefined,
      text: truncate(parts.join(' ')),
    }
  }
  const text = (
    ('excerpt' in found ? found.excerpt : undefined) ??
    found.meta?.description ??
    ''
  ).trim()
  if (!text) {
    return undefined
  }
  return { headline: found.meta?.title ?? found.title, text }
}

const splitHref = (href: string) => {
  const hash = href.indexOf('#')
  return {
    fragment: hash < 0 ? '' : href.slice(hash + 1),
    path: hash < 0 ? href : href.slice(0, hash),
  }
}

// Explicit batch store (+wit/specs/arr/webapp T010, A-FR-002): render
// entries pre-scan the document for preview-enabled links and resolve all
// of them in at most two IN-queries (pages + posts) — round trips are
// independent of the number of links. The store is a plain Map created
// per render and passed through the converter closure — no framework
// magic, fully testable.
export type LinkPreviewStore = Map<string, LinkPreview | undefined>

const storeKey = (href: string) => href

// Collect the hrefs a document will resolve — same href logic the link
// converter applies (internal linkType resolves the linked doc's path).
type LinkishNode = {
  children?: LinkishNode[]
  fields?: {
    doc?: { value?: unknown } | null
    linkType?: string
    preview?: unknown
    url?: string | null
  }
  type?: string
}

export const linkNodeHref = (node: LinkishNode): string => {
  let href = node.fields?.url ?? ''
  if (node.fields?.linkType === 'internal') {
    const doc = node.fields?.doc?.value
    const path =
      doc && typeof doc === 'object' && 'path' in doc
        ? (doc as { path?: unknown }).path
        : null
    href = typeof path === 'string' && path ? `/${path.replace(/^\/+/, '')}` : ''
  }
  return href
}

export function collectPreviewHrefs(nodes: LinkishNode[]): string[] {
  const hrefs = new Set<string>()
  const walk = (list: LinkishNode[]) => {
    for (const node of list) {
      if (
        (node.type === 'link' || node.type === 'autolink') &&
        node.fields?.preview === true
      ) {
        const href = linkNodeHref(node)
        if (href.startsWith('/')) {
          hrefs.add(href)
        }
      }
      if (node.children) {
        walk(node.children)
      }
      // block nodes carry their content in fields, not children
      const blocks = (node as { fields?: { [k: string]: unknown } }).fields
      if (blocks) {
        for (const value of Object.values(blocks)) {
          if (
            value &&
            typeof value === 'object' &&
            'root' in (value as object) &&
            Array.isArray((value as { root?: { children?: unknown[] } }).root?.children)
          ) {
            walk((value as { root: { children: LinkishNode[] } }).root.children)
          }
        }
      }
    }
  }
  walk(nodes)
  return [...hrefs]
}

// Batch-resolve hrefs into the request store: at most two queries
// regardless of link count. Call once per document before rendering.
export async function warmLinkPreviews(
  hrefs: string[],
  draft: boolean,
  store: LinkPreviewStore,
): Promise<void> {
  const missing = hrefs.filter((h) => !store.has(storeKey(h)))
  if (!missing.length) {
    return
  }
  const paths = [...new Set(missing.map((h) => splitHref(h).path))].filter(
    (p) => p.startsWith('/'),
  )
  const found = new Map<string, Page | Post>()
  if (paths.length) {
    const payload = await getPayload({ config: await config })
    const statusWhere: Where = draft ? {} : { _status: { equals: 'published' } }
    for (const collection of ['pages', 'posts'] as const) {
      const { docs } = await payload.find({
        collection,
        draft,
        pagination: false,
        where: { ...statusWhere, path: { in: paths } },
      })
      for (const doc of docs) {
        const path = (doc as { path?: string }).path
        if (path && !found.has(path)) {
          found.set(path, doc as Page | Post)
        }
      }
    }
  }
  for (const href of missing) {
    const { fragment, path } = splitHref(href)
    const doc = found.get(path)
    store.set(storeKey(href), doc ? previewFromDoc(doc, fragment) : undefined)
  }
}

export async function getLinkPreview(
  href: string,
  draft: boolean,
  store?: LinkPreviewStore,
): Promise<LinkPreview | undefined> {
  const { fragment, path } = splitHref(href)
  if (!path.startsWith('/')) {
    return undefined
  }
  // batch path first — warmLinkPreviews has usually answered already
  if (store?.has(storeKey(href))) {
    return store.get(storeKey(href))
  }
  // fallback: individual resolution (call sites without a batch pre-pass)
  const payload = await getPayload({ config: await config })
  const where: Where = {
    path: { equals: path },
    ...(draft ? {} : { _status: { equals: 'published' } }),
  }
  let docs = (
    await payload.find({ collection: 'pages', draft, limit: 1, where })
  ).docs
  if (!docs.length) {
    docs = (
      await payload.find({ collection: 'posts', draft, limit: 1, where })
    ).docs
  }
  const found = docs[0] as Page | Post | undefined
  const preview = found ? previewFromDoc(found, fragment) : undefined
  store?.set(storeKey(href), preview)
  return preview
}
