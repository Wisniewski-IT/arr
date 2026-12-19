import React from 'react'

import type { Post } from '@/payload-types'
import type { AgentRef } from '@/lib/blog'
import { formatDate, parentPath } from '@/lib/blog'
import { postCardContext, type FluidImageContext } from '@/lib/media'
import { cx } from '@/lib/cx'

import { Avatar } from '../atoms/avatar'
import { Link } from '../atoms/link'
import { Card, CardGrid, type CardItem } from './card'

// Post -> card mapping; cover/date become media + badge, excerpt the body,
// and the author becomes a header byline: avatar left, linked name as
// subtitle — the link targets the agent's archive (/blog/<author>).
export const postToCardItem = (
  post: Post,
  agents?: Record<string, AgentRef>,
  mediaContext: FluidImageContext = 'post-card-media-2',
): CardItem => {
  const media =
    post.cover && typeof post.cover === 'object' ? post.cover : undefined
  const author = post.author ? agents?.[post.author] : undefined
  const name = author?.name ?? post.author ?? ''
  return {
    // front-matter `date`, falling back to the doc's creation time
    badge:
      formatDate(post.publishedAt || post.createdAt, post.path) ||
      undefined,
    // slide decks and other excerpt-less posts show the meta description
    description: post.excerpt || post.meta?.description || undefined,
    href: post.path,
    lead: post.author ? (
      <Avatar media={author?.avatarMedia} name={name} size="lg" src={author?.avatarUrl} />
    ) : undefined,
    media,
    mediaAlt: media?.alt ?? post.title,
    mediaContext,
    subtitle: post.author ? (
      <Link href={parentPath(post.path)}>{name}</Link>
    ) : undefined,
    title: post.title,
  }
}

// Paginated archive card grid (.post-list over the .card-grid contract);
// `columns` picks the .post-list-cols-N layout (default 2), `featured`
// renders one standout card above the grid and excludes it from the list.
export const PostList = ({
  agents,
  className,
  columns = 2,
  featured,
  posts,
}: {
  agents?: Record<string, AgentRef>
  className?: string
  columns?: 1 | 2 | 3
  featured?: Post
  posts: Post[]
}) => (
  <>
    {featured ? (
      <div className="post-list-featured">
        <Card {...postToCardItem(featured, agents, 'featured-post-card-media')} featured />
      </div>
    ) : null}
    <CardGrid
      className={cx('post-list', `post-list-cols-${columns}`, className)}
      items={posts
        .filter((post) => post.id !== featured?.id)
        .map((post) => postToCardItem(post, agents, postCardContext(columns)))}
    />
  </>
)
