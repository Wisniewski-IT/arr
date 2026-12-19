
import type { Media, Page, Post } from '@/payload-types'
import type { AgentProfile, AgentRef } from '@/lib/blog'
import {
  blogRoot,
  formatDate,
  parentPath,
  pickFeaturedPost,
} from '@/lib/blog'
import { stripMarkdownAttributes } from '@/lib/markdownAttributes'
import { resolveSlideMediaMarkdown } from '@/lib/slide-media'
import { RichContent } from '@/lib/jsx-converters'

import { asSlideOptions } from '@/lib/slides'

import { Avatar } from '@/components/atoms/avatar'
import { AuthorLine } from '@/components/molecules/author-line'
import { Figure } from '@/components/molecules/figure'
import { Pagination } from '@/components/molecules/pagination'
import { Pill } from '@/components/molecules/pill'
import { PostList } from '@/components/organisms/post-list'
import { SlideDeck } from '@/components/organisms/slide-deck'

import { BlogTagFilter } from './tag-filter.client'

// Shared bodies for the /blog routes — the English tree (this folder) and
// localized trees served through [[...path]] (/<lang>/blog/…) render the
// same markup with a different basePath/emptyLabel.

// Tag filter state for the index: `tags` lists every filter term (tags
// and categories merged by slug) ranked by post count, `selected` the
// active filter terms (?tags=...).
export type BlogFilter = {
  tags: string[]
  selected: string[]
}

export const BlogIndexView = ({
  agents,
  basePath,
  current,
  emptyLabel = 'No posts found.',
  filter,
  intro,
  posts,
  totalPages,
}: {
  agents: Record<string, AgentRef>
  basePath: string
  current: number
  emptyLabel?: string
  filter?: BlogFilter
  intro?: Page
  posts: Post[]
  totalPages: number
}) => {
  // carry the active filter into pagination links; filter changes
  // always reset to page 1 (pill hrefs carry no page param)
  const hrefFor = (p: number) => {
    const params = new URLSearchParams()
    if (p > 1) {
      params.set('page', String(p))
    }
    if (filter?.selected.length) {
      params.set('tags', filter.selected.join(','))
    }
    const qs = params.toString()
    return qs ? `${basePath}?${qs}` : basePath
  }
  return (
    <article className="page blog-index">
      {intro?.content ? (
        <RichContent data={intro.content} />
      ) : null}
      {filter?.tags.length ? (
        <BlogTagFilter
          basePath={basePath}
          key={`${basePath}:${filter.tags.join(',')}`}
          selected={filter.selected}
          tags={filter.tags}
        />
      ) : null}
      {posts.length ? (
        <PostList
          agents={agents}
          featured={pickFeaturedPost(posts)}
          posts={posts}
        />
      ) : (
        <p className="empty">{emptyLabel}</p>
      )}
      <Pagination current={current} hrefFor={hrefFor} total={totalPages} />
    </article>
  )
}

export const AuthorArchiveView = ({
  agent,
  avatarMedia,
  avatarUrl,
  basePath,
  current,
  emptyLabel = 'No posts found.',
  posts,
  totalPages,
}: {
  agent: AgentProfile
  avatarMedia?: Media | null
  avatarUrl?: string
  basePath: string
  current: number
  emptyLabel?: string
  posts: Post[]
  totalPages: number
}) => (
  <article className="page author-archive">
    <header className="author-header">
      <Avatar media={avatarMedia} name={agent.name} size="lg" src={avatarUrl} />
      <div>
        <h1>{agent.name}</h1>
        {agent.role ? <p className="author-role">{agent.role}</p> : null}
        {agent.bio ? <p className="author-bio">{agent.bio}</p> : null}
      </div>
    </header>
    {posts.length ? (
      <PostList
        agents={{
          [agent.slug]: {
            avatarMedia,
            avatarUrl,
            name: agent.name,
            slug: agent.slug,
          },
        }}
        posts={posts}
      />
    ) : (
      <p className="empty">{emptyLabel}</p>
    )}
    <Pagination
      current={current}
      hrefFor={(p) => (p > 1 ? `${basePath}?page=${p}` : basePath)}
      total={totalPages}
    />
  </article>
)

export const PostArticle = async ({
  agent,
  avatarMedia,
  avatarUrl,
  doc,
}: {
  agent?: AgentProfile
  avatarMedia?: Media | null
  avatarUrl?: string
  doc: Post
}) => {
  const root = blogRoot(doc.path)
  const cover =
    doc.cover && typeof doc.cover === 'object' ? doc.cover : undefined
  const date = doc.publishedAt || doc.createdAt

  return (
    <article
      className="page post"
      data-author={doc.author ?? undefined}
      data-template={doc.template || undefined}
    >
      <header className="post-header">
        <h1>{doc.title}</h1>
        <div className="post-meta">
          <time dateTime={date}>{formatDate(date, doc.path)}</time>
          {doc.author ? (
            <AuthorLine
              avatarMedia={avatarMedia}
              avatarUrl={avatarUrl}
              href={parentPath(doc.path)}
              name={agent?.name ?? doc.author}
            />
          ) : null}
        </div>
        {doc.categories?.length || doc.tags?.length ? (
          <nav className="post-taxonomy">
            {doc.categories?.map((category) => (
              <Pill href={`${root}/blog/kategorie/${category}`} key={category}>
                {category}
              </Pill>
            ))}
            {doc.tags?.map((tag) => (
              <Pill href={`${root}/blog/tag/${tag}`} key={tag}>
                {tag}
              </Pill>
            ))}
          </nav>
        ) : null}
      </header>
      {doc.template === 'slide' ? (
        <SlideDeck
          markdown={await resolveSlideMediaMarkdown(
            stripMarkdownAttributes(doc.markdownRaw ?? ''),
            { slideWidth: Number(asSlideOptions(doc.slideOptions)?.width) || 960 },
          )}
          options={asSlideOptions(doc.slideOptions)}
        />
      ) : (
        <>
          {cover ? <Figure context="post-cover-figure" media={cover} /> : null}
          {doc.content ? (
            <RichContent data={doc.content} />
          ) : null}
        </>
      )}
    </article>
  )
}
