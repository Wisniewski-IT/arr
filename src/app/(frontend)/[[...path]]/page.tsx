import { notFound } from 'next/navigation.js'

import React, { cache } from 'react'

import type { Job, Page } from '@/payload-types'
import config from '@/payload.config'

import { DraftBanner } from '@/components/draft-banner'
import { JobDetailTemplate } from '@/components/templates/job-detail'
import { JobsListFallback } from '@/components/templates/jobs-list'
import { renderTemplate } from '@/components/templates/registry'
import { RichContent } from '@/lib/jsx-converters'
import { withPublishedWordDiff } from '@/lib/preview-diff'
import { getRequestDraft } from '@/lib/review'
import { docAlternates } from '@/lib/seo'
import { jobsPluginOptions } from '@/plugins/jobs'

import { LangBlog, isLangBlogPath, langBlogMetadata } from './lang-blog'

import { getPayload } from '@/lib/payload'
type Props = {
  params: Promise<{ path?: string[] }>
  searchParams: Promise<{
    applied?: string
    from?: string
    tags?: string | string[]
    page?: string
    [key: string]: string | string[] | undefined
  }>
}

// React cache() — per-request memoization (+wit/specs/arr/webapp T006,
// A-FR-001): generateMetadata and the page render resolve the same
// document; within one request the find executes once, not twice. No
// cross-request caching — freshness is unaffected.
const findPage = cache(async (route: string, draft: boolean) => {
  const payload = await getPayload({ config: await config })
  const { docs } = await payload.find({
    collection: 'pages',
    draft,
    limit: 1,
    where: {
      ...(draft ? {} : { _status: { equals: 'published' } }),
      path: { equals: route },
    },
  })
  return docs[0] as Page | undefined
})

// Jobs plugin (spec +wit/specs/arr/jobs/, FR-008): detail routes resolve
// the same way pages do — by the document's own `path` field.
const findJob = cache(async (route: string, draft: boolean) => {
  if (jobsPluginOptions.enabled === false) {
    return undefined
  }
  const payload = await getPayload({ config: await config })
  const { docs } = await payload.find({
    collection: 'jobs',
    draft,
    limit: 1,
    where: {
      ...(draft ? {} : { _status: { equals: 'published' } }),
      path: { equals: route },
    },
  })
  return docs[0] as Job | undefined
})

export async function generateMetadata({ params }: Props) {
  const { path = [] } = await params
  const draft = await getRequestDraft()
  if (isLangBlogPath(path)) {
    return langBlogMetadata(path, draft)
  }
  const page = await findPage(`/${path.join('/')}`, draft)
  if (!page) {
    const job = await findJob(`/${path.join('/')}`, draft)
    if (!job) {
      return {}
    }
    return {
      description: job.meta?.description ?? undefined,
      ...(job.meta?.noindex ? { robots: { index: false } } : {}),
      title: job.meta?.title ?? job.title,
    }
  }
  const alternates = await docAlternates('pages', page.path, draft)
  return {
    alternates,
    description: page.meta?.description ?? undefined,
    openGraph: { url: alternates.canonical },
    ...(page.meta?.noindex ? { robots: { index: false } } : {}),
    title: page.meta?.title ?? page.title,
  }
}

export default async function SitePage({ params, searchParams }: Props) {
  const { path = [] } = await params
  const query = await searchParams
  const { applied, from, page, tags } = query
  const draft = await getRequestDraft()

  if (isLangBlogPath(path)) {
    return (
      <LangBlog
          draft={draft}
          from={from}
          tags={tags}
          page={page}
          segments={path}
        />
    )
  }

  const route = `/${path.join('/')}`
  const doc = await findPage(route, draft)

  if (!doc) {
    // FR-006/FR-013: the configured basePath falls back to the jobs list
    // when no document claims the route.
    if (
      jobsPluginOptions.enabled !== false &&
      route === jobsPluginOptions.basePath
    ) {
      const fallback = await JobsListFallback({ searchParams: query })
      if (fallback) {
        return fallback
      }
    }
    const job = await findJob(route, draft)
    if (!job) {
      notFound()
    }
    const previewJob = await withPublishedWordDiff('jobs', job, [
      'benefits',
      'contacts',
      'description',
      'qualifications',
      'responsibilities',
    ])
    return (
      <>
        <JobDetailTemplate applied={applied === '1'} job={previewJob} />
        <DraftBanner collection="jobs" doc={job} from={from} />
      </>
    )
  }

  const previewDoc = await withPublishedWordDiff('pages', doc, ['content'])
  return (
    <>
      {renderTemplate(previewDoc, (data) =>
        data ? <RichContent data={data} /> : null,
      query)}
      <DraftBanner collection="pages" doc={doc} from={from} />
    </>
  )
}
