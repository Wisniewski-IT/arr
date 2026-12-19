import { notFound } from 'next/navigation.js'
import React from 'react'

import { DraftBanner } from '@/components/draft-banner'
import {
  getAgent,
  getMediaBySourcePath,
  getPostByPath,
} from '@/lib/blog'
import { withPublishedWordDiff } from '@/lib/preview-diff'
import { getRequestDraft } from '@/lib/review'
import { docAlternates } from '@/lib/seo'

import { PostArticle } from '../../views'

type Props = {
  params: Promise<{ author: string; post: string }>
  searchParams: Promise<{ from?: string }>
}

const findPost = (author: string, post: string, draft: boolean) =>
  getPostByPath(`/blog/${author}/${post}`, draft)

// ISR with a 24 h TTL backstop (staleness budget, +wit/specs/arr/caching):
// publish-driven revalidatePath invalidation is the primary freshness
// mechanism; the TTL only bounds staleness when invalidation misses.
// Renders that use Request-time APIs (filtered listing branches) stay
// dynamic regardless — the export is inert for them.
export const revalidate = 86400

// Runtime ISR registration — see the catch-all page for rationale.
export async function generateStaticParams() {
  return []
}

export async function generateMetadata({ params }: Props) {
  const { author, post } = await params
  const draft = await getRequestDraft()
  const doc = await findPost(author, post, draft)
  if (!doc) {
    return {}
  }
  const alternates = await docAlternates('posts', doc.path, draft)
  return {
    alternates,
    description: doc.meta?.description ?? doc.excerpt ?? undefined,
    openGraph: { url: alternates.canonical },
    ...(doc.meta?.noindex ? { robots: { index: false } } : {}),
    title: doc.meta?.title ?? doc.title,
  }
}

export default async function BlogPost({ params, searchParams }: Props) {
  const { author, post } = await params
  const draft = await getRequestDraft()
  // `from` is a review-flow param — draft renders are cache-bypassed
  // anyway, so searchParams resolves only in draft context; the published
  // render must not touch the Request-time API (arr/caching).
  const from = draft ? (await searchParams).from : undefined
  const doc = await findPost(author, post, draft)
  if (!doc) {
    notFound()
  }
  const agent = doc.author ? await getAgent(doc.author, draft) : undefined
  const avatarMedia = await getMediaBySourcePath(agent?.avatar, draft, agent?.avatarSourceRepo)

  const previewDoc = await withPublishedWordDiff('posts', doc, ['content'])
  return (
    <>
      <PostArticle agent={agent} avatarMedia={avatarMedia} doc={previewDoc} />
      <DraftBanner collection="posts" doc={doc} from={from} />
    </>
  )
}
