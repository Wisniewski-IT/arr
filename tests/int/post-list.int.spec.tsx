import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import type { Post } from '@/payload-types'
import { pickFeaturedPost } from '@/lib/blog'
import { PostList } from '@/components/organisms/post-list'

const post = (over: Partial<Post> = {}): Post =>
  ({
    id: 1,
    path: '/blog/alice/post',
    slug: 'post',
    title: 'A post',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...over,
  }) as Post

const render = (el: React.ReactElement) => renderToStaticMarkup(el)

describe('post list layouts', () => {
  it('defaults to the two-column contract class', () => {
    const html = render(<PostList posts={[post()]} />)
    expect(html).toContain('class="card-grid post-list post-list-cols-2"')
  })

  it('maps the columns prop to .post-list-cols-N', () => {
    expect(render(<PostList columns={1} posts={[post()]} />)).toContain(
      'post-list-cols-1',
    )
    expect(render(<PostList columns={3} posts={[post()]} />)).toContain(
      'post-list-cols-3',
    )
  })

  it('renders one card per post in input order', () => {
    const html = render(
      <PostList
        posts={[
          post({ id: 1, title: 'First' }),
          post({ id: 2, title: 'Second' }),
          post({ id: 3, title: 'Third' }),
        ]}
      />,
    )
    expect(html.match(/card-title/g)?.length).toBe(3)
    expect(html.indexOf('First')).toBeLessThan(html.indexOf('Second'))
    expect(html.indexOf('Second')).toBeLessThan(html.indexOf('Third'))
  })
})

describe('featured post', () => {
  it('renders once in a featured card above the grid, not duplicated', () => {
    const html = render(
      <PostList
        featured={post({ id: 1, title: 'Featured post' })}
        posts={[
          post({ id: 1, title: 'Featured post' }),
          post({ id: 2, title: 'Regular post' }),
        ]}
      />,
    )
    expect(html).toContain('post-list-featured')
    expect(html).toContain('card featured')
    expect(html.indexOf('post-list-featured')).toBeLessThan(
      html.indexOf('card-grid'),
    )
    expect(html.match(/Featured post/g)?.length).toBe(1) // once, in the featured headline
    expect(html).toContain('Regular post')
  })

  it('renders no featured slot without a featured post', () => {
    expect(render(<PostList posts={[post()]} />)).not.toContain(
      'post-list-featured',
    )
  })
})


  it('emits the column-aware responsive sizes contract for card media', () => {
    const cover = {
      alt: 'Cover',
      filename: 'cover.jpg',
      createdAt: '2026-01-01T00:00:00.000Z',
      height: 1200,
      id: 10,
      mimeType: 'image/jpeg',
      updatedAt: '2026-01-01T00:00:00.000Z',
      url: '/api/media/file/cover.jpg',
      width: 2400,
    }
    for (const [columns, sizes] of [
      [1, '(min-width: 60rem) 910px, calc(100vw - 50px)'],
      [2, '(min-width: 60rem) 446px, (max-width: 48rem) calc(100vw - 50px), calc(50vw - 34px)'],
      [3, '(min-width: 60rem) 291.33px, (max-width: 48rem) calc(100vw - 50px), calc(33.333333vw - 28.666667px)'],
    ] as const) {
      const html = render(<PostList columns={columns} posts={[post({ cover } as Partial<Post>)]} />)
      expect(html).toContain('srcSet=')
      expect(html).toContain(sizes.replaceAll('&', '&amp;'))
    }
  })

  it('uses the featured-media sizes contract for the featured card', () => {
    const cover = {
      alt: 'Cover',
      filename: 'cover.jpg',
      createdAt: '2026-01-01T00:00:00.000Z',
      height: 1200,
      id: 10,
      mimeType: 'image/jpeg',
      updatedAt: '2026-01-01T00:00:00.000Z',
      url: '/api/media/file/cover.jpg',
      width: 2400,
    }
    const html = render(<PostList featured={post({ cover } as Partial<Post>)} posts={[post({ cover } as Partial<Post>)]} />)
    expect(html).toContain('(min-width: 60rem) 360.8px, (min-width: 48rem) calc(40vw - 23.2px), calc(100vw - 50px)')
  })

describe('featured post selection', () => {
  it('prefers the post tagged "featured" over the newest', () => {
    const picked = pickFeaturedPost([
      post({ id: 1, title: 'Newest' }),
      post({ id: 2, tags: ['featured'], title: 'Pinned' }),
    ])
    expect(picked?.title).toBe('Pinned')
  })

  it('falls back to the newest post without a featured tag', () => {
    const picked = pickFeaturedPost([
      post({ id: 1, title: 'Newest' }),
      post({ id: 2, tags: ['news'], title: 'Other' }),
    ])
    expect(picked?.title).toBe('Newest')
    expect(pickFeaturedPost([])).toBeUndefined()
  })
})

describe('post to card fallbacks', () => {
  it('uses the meta description when the excerpt is missing', () => {
    const html = render(
      <PostList
        posts={[
          post({
            meta: { description: 'Meta description text' },
          } as Partial<Post>),
        ]}
      />,
    )
    expect(html).toContain('Meta description text')
  })

  it('omits the body when neither excerpt nor meta description exists', () => {
    const html = render(<PostList posts={[post()]} />)
    expect(html).not.toContain('card-text')
    expect(html).not.toContain('card-media')
  })

  it('shows no byline for a post without an author', () => {
    const html = render(<PostList posts={[post()]} />)
    expect(html).not.toContain('card-subtext')
  })

  it('shows the raw slug when the author has no agent entry', () => {
    const html = render(
      <PostList posts={[post({ author: 'ghost' })]} />,
    )
    expect(html).toContain('card-subtext')
    expect(html).toContain('>ghost</a>')
  })

  it('links the resolved author name to the author archive', () => {
    const html = render(
      <PostList
        agents={{
          alice: { name: 'Alice A.', slug: 'alice' },
        }}
        posts={[post({ author: 'alice' })]}
      />,
    )
    expect(html).toContain('Alice A.')
    expect(html).toContain('href="/blog/alice"')
  })
})
