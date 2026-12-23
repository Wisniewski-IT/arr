import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { Card, CardGrid } from '@/components/organisms/card'

const item = {
  badge: '6 December 2026',
  meta: '3 min read',
  description: 'An excerpt.',
  href: '/blog/author/post',
  mediaAlt: 'Cover image',
  mediaSrc: '/media/cover.jpg',
  subtitle: 'The Author',
  title: 'A post title',
}

const render = (el: React.ReactElement) => renderToStaticMarkup(el)

describe('card anatomy', () => {
  it('renders sections in fixed order and labels the card by its title', () => {
    const html = render(<Card {...item} />)
    const order = [
      html.indexOf('card-media'),
      html.indexOf('card-title'),
      html.indexOf('card-text'),
      html.indexOf('card-footer'),
    ]
    expect(order.every((i) => i >= 0)).toBe(true)
    expect(order).toEqual([...order].sort((a, b) => a - b))

    const labelledby = /aria-labelledby="([^"]+)"/.exec(html)?.[1]
    expect(labelledby).toBeTruthy()
    expect(html).toContain(`<h3 class="card-title" id="${labelledby}"`)
  })

  it('links headline, media and body to the content in the same tab', () => {
    const html = render(<Card {...item} />)
    expect(html).toContain(
      `<a class="card-headline-link" href="${item.href}">${item.title}</a>`,
    )
    expect(html).toContain(`<a class="card-media" href="${item.href}">`)
    expect(html).toContain(`<a class="card-body-link" href="${item.href}">`)
    expect(html).not.toContain('target="_blank"')
  })

  it('ends the body link with a continue icon and has no action link', () => {
    const html = render(<Card {...item} />)
    expect(html).toContain('card-continue')
    expect(html.indexOf('card-continue')).toBeGreaterThan(
      html.indexOf('card-body-link'),
    )
    expect(html).not.toContain('card-link')
    expect(html).not.toContain('Read more')
    // no footer when neither badge nor meta is present
    expect(
      render(<Card title="T" description="d" href="/x" />),
    ).not.toContain('card-footer')
  })

  it('renders the badge inside the footer before meta', () => {
    for (const featured of [false, true]) {
      const html = render(<Card {...item} featured={featured} />)
      const footer = html.indexOf('card-footer')
      const badge = html.indexOf('card-badge')
      const title = html.indexOf('card-title')
      expect(badge).toBeGreaterThan(title)
      expect(badge).toBeGreaterThan(footer)
      expect(badge).toBeLessThan(html.indexOf(item.meta))
    }
  })

  it('degrades to a minimal card for a title-only item', () => {
    const html = render(<Card title="Only title" />)
    expect(html).toContain('card-title')
    expect(html).not.toContain('<a')
    expect(html).not.toContain('card-footer')
    expect(html).not.toContain('card-media')
  })
})

describe('card grid', () => {

  it('derives item-count-aware media sizes for structured media items', () => {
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
    const html = render(
      <CardGrid
        items={[
          { media: cover, title: 'First' },
          { media: cover, title: 'Second' },
        ]}
      />,
    )
    expect(html.match(/\(min-width: 60rem\) 446px/g)?.length).toBe(4)
    expect(html.match(/<img /g)?.length).toBe(2)
    expect(html).toContain('calc(50vw - 34px)')
  })

  it('renders items in order under .card-grid plus consumer class', () => {
    const html = render(
      <CardGrid
        className="post-list"
        items={[{ title: 'First' }, { title: 'Second' }]}
      />,
    )
    expect(html).toContain('class="card-grid post-list"')
    expect(html.indexOf('First')).toBeLessThan(html.indexOf('Second'))
  })
})
