import { postFilterTermsTag } from '@/lib/cache-tags'
import { cachedDerivation } from '@/lib/derived-cache'
import { type Where } from 'payload'
import { cache } from 'react'

import type { Media, Page, Post } from '@/payload-types'
import config from '@/payload.config'

// Shared queries for the /blog routes. Taxonomy is data: agent profiles
// live in the `structures` doc "agents", optional term labels in
// "taxonomies" — both pushed from <site>/+structure/*.yml.
import { getPayload } from '@/lib/payload'
export const POSTS_PER_PAGE = 12

// ?page= parser shared by all blog routes — Number() alone would pass
// Infinity and fractions through to the Postgres OFFSET.
export const parsePageParam = (page: string | undefined): number => {
  const n = Number(page)
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1
}

// `?tags=a,b` lists the active filter terms on the blog index. Tags and
// categories are handled identically — a slug present in either field
// matches. No param (or an empty value) means no filtering - every post
// is shown and every pill is inactive.
export const parseTagsParam = (value?: string | string[]) =>
  value === undefined
    ? []
    : [
        ...new Set(
          (Array.isArray(value) ? value.join(',') : value)
            .split(',')
            .map((v) => v.trim())
            .filter(Boolean),
        ),
      ]

export type AgentProfile = {
  // media sourcePath, resolved to a URL via getMediaUrl()
  avatar?: string
  avatarSourceRepo?: string
  bio?: string
  name: string
  role?: string
  slug: string
}

export type TaxonomyTerm = {
  description?: string
  label: string
  slug: string
}

const publishedOnly = (draft: boolean): Where =>
  draft ? {} : { _status: { equals: 'published' } }

// Path helpers for localized blogs: English posts live at /blog/…,
// translations under /<lang>/blog/… (mirrors the `*/blog/**` sync route).
// blogRoot('//blog/x' → ''), parentPath('/de/blog/a/b' → '/de/blog/a').
export const blogRoot = (path: string) => path.slice(0, path.indexOf('/blog'))
export const parentPath = (path: string) =>
  path.slice(0, path.lastIndexOf('/'))

// `like` is useless for prefixes — the drizzle adapter wraps the value in
// %…% (substring match), so '/de/blog/…' matches `like '/blog/%'`. Use a
// half-open range instead: '/' sorts just below '0', so
// [pathPrefix + '/', pathPrefix + '0') covers exactly pathPrefix/… .
export const pathPrefixWhere = (prefix: string): Where => ({
  and: [
    { path: { greater_than_equal: `${prefix}/` } },
    { path: { less_than: `${prefix}0` } },
  ],
})

export async function getPostsPage({
  author,
  category,
  draft,
  includeTags,
  page = 1,
  pathPrefix,
  tag,
}: {
  author?: string
  category?: string
  draft: boolean
  includeTags?: string[]
  page?: number
  pathPrefix?: string
  tag?: string
}) {
  const payload = await getPayload({ config: await config })
  return payload.find({
    collection: 'posts',
    draft,
    limit: POSTS_PER_PAGE,
    page,
    sort: '-publishedAt',
    where: {
      ...publishedOnly(draft),
      ...(author ? { author: { equals: author } } : {}),
      ...(category ? { categories: { contains: category } } : {}),
      ...(tag ? { tags: { contains: tag } } : {}),
      // flat sibling `and`/`or` keys are silently mishandled by the query
      // combination — nest the `or` inside the `and` list instead
      ...(includeTags?.length || pathPrefix
        ? {
            and: [
              ...(includeTags?.length ? [filterTermsWhere(includeTags)] : []),
              ...(pathPrefix ? (pathPrefixWhere(pathPrefix).and ?? []) : []),
            ],
          }
        : {}),
    },
  })
}

// Tags and categories share one filter vocabulary: a slug used as both
// counts and matches once. Filter pills are ranked by post count over
// all published posts under pathPrefix - the order is independent of
// ?tags, so a toggled pill only flips its active state in place and
// never moves.
export const postFilterTerms = (post: {
  categories?: null | string[]
  tags?: null | string[]
}) => [...new Set([...(post.tags ?? []), ...(post.categories ?? [])])]

export const filterTermsWhere = (terms: string[]): Where => ({
  or: [
    { tags: { in: terms } },
    { categories: { in: terms } },
  ],
})

// The index leads with the post tagged `featured`; without one the
// newest post (first in archive order) takes the slot.
export const FEATURED_TAG = 'featured'

export const pickFeaturedPost = <T extends { tags?: null | string[] }>(
  posts: T[],
): T | undefined => posts.find((p) => p.tags?.includes(FEATURED_TAG)) ?? posts[0]


async function scanFilterTerms(pathPrefix: string, draft: boolean) {
  const payload = await getPayload({ config: await config })
  const { docs } = await payload.find({
    collection: 'posts',
    draft,
    pagination: false,
    select: { categories: true, tags: true },
    where: {
      ...publishedOnly(draft),
      ...pathPrefixWhere(pathPrefix),
    },
  })
  const counts = new Map<string, number>()
  for (const doc of docs as Post[]) {
    for (const term of postFilterTerms(doc)) {
      counts.set(term, (counts.get(term) ?? 0) + 1)
    }
  }
  const rank = (a: string, b: string) =>
    (counts.get(b) ?? 0) - (counts.get(a) ?? 0) || a.localeCompare(b)
  return [...counts.keys()].sort(rank)
}

// Derived register entry (+wit/specs/arr/webapp T008): published reads are
// served from the framework cache keyed by language tree — the ranking
// changes only when posts are published/unpublished/deleted, and the
// write-path hooks invalidate the group tag then. Draft reads bypass.
export async function getTags(pathPrefix: string, draft: boolean) {
  if (draft) {
    return scanFilterTerms(pathPrefix, draft)
  }
  return cachedDerivation(
    ['post-filter-terms', pathPrefix],
    [postFilterTermsTag],
    () => scanFilterTerms(pathPrefix, false),
  )
}

// Optional intro/meta source for a blog index: a `pages` doc at the index
// path (e.g. /blog or /de/blog) supplies copy above the post list.
// React cache() — per-request memoization (+wit/specs/arr/webapp T006,
// A-FR-001): generateMetadata and render share these resolutions within
// one request; the same-arg find executes once, not twice. No
// cross-request caching — freshness unaffected.
export const getIntroPage = cache(async (path: string, draft: boolean) => {
  const payload = await getPayload({ config: await config })
  const { docs } = await payload.find({
    collection: 'pages',
    draft,
    limit: 1,
    where: {
      ...publishedOnly(draft),
      path: { equals: path },
    },
  })
  return docs[0] as Page | undefined
})

export const getPostByPath = cache(async (path: string, draft: boolean) => {
  const payload = await getPayload({ config: await config })
  const { docs } = await payload.find({
    collection: 'posts',
    draft,
    limit: 1,
    where: {
      ...publishedOnly(draft),
      path: { equals: path },
    },
  })
  return docs[0] as Post | undefined
})

async function findStructureDocument(name: string, draft: boolean) {
  try {
    const payload = await getPayload({ config: await config })
    const { docs } = await payload.find({
      collection: 'structures',
      draft,
      limit: 1,
      where: {
        name: { equals: name },
        ...publishedOnly(draft),
      },
    })
    return docs[0]
  } catch {
    return undefined
  }
}

async function findStructure(name: string, draft: boolean) {
  return (await findStructureDocument(name, draft))?.data
}

export const getAgents = cache(async (draft: boolean): Promise<AgentProfile[]> => {
  const structure = await findStructureDocument('agents', draft)
  const data = structure?.data as
    | { agents?: unknown }
    | unknown[]
    | undefined
  const list = Array.isArray(data) ? data : data?.agents
  if (!Array.isArray(list)) {
    return []
  }
  return list.flatMap((raw) => {
    const agent = raw as Record<string, unknown>
    if (
      typeof agent?.slug !== 'string' ||
      typeof agent?.name !== 'string'
    ) {
      return []
    }
    return [
      {
        avatar: typeof agent.avatar === 'string' ? agent.avatar : undefined,
        avatarSourceRepo: typeof structure?.sourceRepo === 'string' ? structure.sourceRepo : undefined,
        bio: typeof agent.bio === 'string' ? agent.bio : undefined,
        name: agent.name,
        role: typeof agent.role === 'string' ? agent.role : undefined,
        slug: agent.slug,
      },
    ]
  })
})

export async function getAgent(slug: string, draft: boolean) {
  return (await getAgents(draft)).find((agent) => agent.slug === slug)
}

export type AgentRef = { avatarMedia?: Media | null; avatarUrl?: string; name: string; slug: string }

// Display data for post-card bylines — one agents-doc lookup plus one
// media lookup per author actually present in the list.
export async function getAgentMap(
  slugs: (null | string | undefined)[],
  draft: boolean,
): Promise<Record<string, AgentRef>> {
  const wanted = new Set(slugs.filter((slug): slug is string => !!slug))
  if (!wanted.size) {
    return {}
  }
  const agents = (await getAgents(draft)).filter((agent) => wanted.has(agent.slug))
  const mediaByPath = await getMediaBySourcePaths(
    agents.flatMap((agent) =>
      agent.avatar
        ? [{ sourcePath: agent.avatar, sourceRepo: agent.avatarSourceRepo }]
        : [],
    ),
    draft,
  )
  const entries = agents.map((agent) => {
    const avatarMedia = agent.avatar
      ? mediaByPath.get(mediaSourceKey({ sourcePath: agent.avatar, sourceRepo: agent.avatarSourceRepo }))
      : undefined
    return [
      agent.slug,
      {
        avatarMedia,
        avatarUrl: avatarMedia?.sizes?.avatar?.url ?? avatarMedia?.url ?? undefined,
        name: agent.name,
        slug: agent.slug,
      },
    ] as const
  })
  return Object.fromEntries(entries)
}

export async function getTaxonomyTerm(
  kind: 'categories' | 'tags',
  slug: string,
  draft: boolean,
): Promise<TaxonomyTerm | undefined> {
  const data = (await findStructure('taxonomies', draft)) as
    | Record<string, unknown>
    | undefined
  const raw = data?.[kind]
  // accepts both [{ slug, label, … }] and { slug: { label, … } } shapes
  const term = Array.isArray(raw)
    ? (raw as Record<string, unknown>[]).find((t) => t?.slug === slug)
    : ((raw as Record<string, Record<string, unknown>> | undefined)?.[slug])
  if (!term || typeof term !== 'object') {
    return undefined
  }
  const record = term as Record<string, unknown>
  return {
    description:
      typeof record.description === 'string'
        ? record.description
        : undefined,
    label: typeof record.label === 'string' ? record.label : slug,
    slug,
  }
}

export type MediaSourceReference =
  | string
  | { sourcePath: string; sourceRepo?: string }

const normalizeMediaSourceReference = (
  reference: MediaSourceReference,
): { sourcePath: string; sourceRepo?: string} =>
  typeof reference === 'string' ? { sourcePath: reference } : reference

export const mediaSourceKey = (reference: MediaSourceReference) => {
  const normalized = normalizeMediaSourceReference(reference)
  return normalized.sourceRepo
    ? `${normalized.sourceRepo} ${normalized.sourcePath}`
    : normalized.sourcePath
}

export async function getMediaBySourcePaths(
  references: MediaSourceReference[],
  draft: boolean,
) {
  const normalized = [
    ...new Map(
      references
        .map(normalizeMediaSourceReference)
        .filter((reference) => reference.sourcePath)
        .map((reference) => [mediaSourceKey(reference), reference]),
    ).values(),
  ]
  if (!normalized.length) {
    return new Map<string, Media>()
  }
  const unscoped = [...new Set(
    normalized.filter((reference) => !reference.sourceRepo).map((reference) => reference.sourcePath),
  )]
  const scoped = normalized.filter((reference) => reference.sourceRepo)
  const clauses: Where[] = [
    ...(unscoped.length ? [{ sourcePath: { in: unscoped } } as Where] : []),
    ...scoped.map((reference): Where => ({
      and: [
        { sourcePath: { equals: reference.sourcePath } },
        { sourceRepo: { equals: reference.sourceRepo } },
      ],
    })),
  ]
  try {
    const payload = await getPayload({ config: await config })
    const { docs } = await payload.find({
      collection: 'media',
      draft,
      pagination: false,
      where: clauses.length === 1 ? clauses[0] : { or: clauses },
    })
    const mediaDocs = docs as Media[]
    const matches = normalized.flatMap((reference) => {
      const doc = mediaDocs.find((candidate) =>
        candidate.sourcePath === reference.sourcePath &&
        (!reference.sourceRepo || candidate.sourceRepo === reference.sourceRepo),
      )
      return doc ? [[mediaSourceKey(reference), doc] as const] : []
    })
    return new Map(matches)
  } catch {
    return new Map<string, Media>()
  }
}

export async function getMediaBySourcePath(
  sourcePath: string | undefined,
  draft: boolean,
  sourceRepo?: string,
) {
  if (!sourcePath) {
    return undefined
  }
  const reference = sourceRepo ? { sourcePath, sourceRepo } : sourcePath
  return (await getMediaBySourcePaths([reference], draft)).get(mediaSourceKey(reference))
}

export async function getMediaUrl(
  sourcePath: string | undefined,
  draft: boolean,
  size?: 'avatar' | 'card',
  sourceRepo?: string,
) {
  const doc = await getMediaBySourcePath(sourcePath, draft, sourceRepo)
  return (size ? doc?.sizes?.[size]?.url : undefined) ?? doc?.url ?? undefined
}

export function formatDate(value?: null | string, path?: string) {
  if (!value) {
    return ''
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return ''
  }
  // post paths carry the lang prefix (/<lang>/blog/…); the default tree
  // is German, /en keeps the previous en-GB rendering
  const lang = path ? blogRoot(path).slice(1) : ''
  return date.toLocaleDateString(lang === 'en' ? 'en-GB' : lang || 'de', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}
