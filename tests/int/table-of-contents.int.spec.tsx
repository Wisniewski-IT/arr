import {
  act,
  cleanup,
  fireEvent,
  render as renderClient,
} from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { TableOfContents } from '@/components/molecules/table-of-contents'
import {
  ShowcaseAtoms,
  ShowcaseMolecules,
  ShowcaseOrganisms,
  showcaseTocItems,
  type ShowcaseSection,
} from '@/components/component-showcase'

const items = [
  { href: '#overview', label: 'Overview' },
  { href: '#connecting', label: 'Connecting' },
  { href: '#custom-connector', label: 'Custom connector', level: 3 },
] as const

const render = (el: React.ReactElement) => renderToStaticMarkup(el)

describe('table of contents', () => {
  it('renders a labelled navigation landmark with links in input order', () => {
    const html = render(<TableOfContents items={[...items]} />)
    expect(html).toContain('<aside class="toc"')
    expect(html).toContain('<nav aria-label="On this page" class="toc-nav"')
    expect(html).toContain('<h2 class="toc-title">On this page</h2>')
    expect(html.indexOf('Overview')).toBeLessThan(html.indexOf('Connecting'))
    expect(html.indexOf('Connecting')).toBeLessThan(
      html.indexOf('Custom connector'),
    )
    expect(html).toContain('href="#overview"')
    expect(html).toContain('href="#connecting"')
    expect(html).toContain('href="#custom-connector"')
  })

  it('marks level-3 entries nested and the first entry current', () => {
    const html = render(<TableOfContents items={[...items]} />)
    expect(html).toContain('toc-link toc-link-nested')
    expect(html).toContain('aria-current="location"')
    expect(html.indexOf('aria-current="location"')).toBeLessThan(
      html.indexOf('Overview'),
    )
  })

  it('uses a configurable title and can omit the back-to-top control', () => {
    const html = render(
      <TableOfContents
        items={[...items]}
        showBackToTop={false}
        title="Inhalt dieser Seite"
      />,
    )
    expect(html).toContain('aria-label="Inhalt dieser Seite"')
    expect(html).toContain('Inhalt dieser Seite')
    expect(html).not.toContain('toc-back-top')
  })

  it('renders the back-to-top button hidden before scrolling', () => {
    const html = render(<TableOfContents items={[...items]} />)
    expect(html).toContain('class="toc-back-top"')
    expect(html).toContain('type="button"')
    expect(html).toContain('visibility:hidden')
    expect(html).toContain('toc-back-top-icon')
    expect(html).toContain('Back to top')
  })

  it('renders nothing for an empty item list', () => {
    expect(render(<TableOfContents items={[]} />)).toBe('')
  })

  it('moves aria-current when an entry is clicked', () => {
    const { getByRole } = renderClient(
      <TableOfContents items={[...items]} />,
    )
    const link = getByRole('link', { name: 'Custom connector' })
    fireEvent.click(link)
    expect(link.getAttribute('aria-current')).toBe('location')
    expect(
      getByRole('link', { name: 'Overview' }).getAttribute('aria-current'),
    ).toBeNull()
  })

  it('moves aria-current when the observer reports a visible heading', () => {
    const callbacks: IntersectionObserverCallback[] = []
    class IntersectionObserverMock implements IntersectionObserver {
      readonly root = null
      readonly rootMargin = '0px'
      readonly thresholds = []

      constructor(callback: IntersectionObserverCallback) {
        callbacks.push(callback)
      }

      disconnect = () => {}
      observe = () => {}
      takeRecords = () => []
      unobserve = () => {}
    }
    Object.defineProperty(window, 'IntersectionObserver', {
      configurable: true,
      value: IntersectionObserverMock,
    })

    renderClient(
      <>
        <h2 id="overview">Overview heading</h2>
        <h2 id="connecting">Connecting heading</h2>
        <TableOfContents items={[...items]} />
      </>,
    )
    const target = document.getElementById('connecting')
    expect(target).toBeTruthy()
    expect(callbacks).toHaveLength(1)
    act(() => {
      callbacks[0]?.(
        [
          {
            boundingClientRect: { top: 20 },
            isIntersecting: true,
            target,
          } as unknown as IntersectionObserverEntry,
        ],
        {} as IntersectionObserver,
      )
    })
    expect(
      document
        .querySelector('a[href="#connecting"]')
        ?.getAttribute('aria-current'),
    ).toBe('location')
  })

  it('generates styleguide TOC entries matching anchored showcase sections', () => {
    const cases: [ShowcaseSection, typeof ShowcaseAtoms][] = [
      ['atoms', ShowcaseAtoms],
      ['molecules', ShowcaseMolecules],
      ['organisms', ShowcaseOrganisms],
    ]
    for (const [section, Showcase] of cases) {
      const entries = showcaseTocItems(section)
      expect(entries.length).toBeGreaterThan(0)
      expect(new Set(entries.map((entry) => entry.href)).size).toBe(
        entries.length,
      )
      const html = render(<Showcase previews />)
      for (const entry of entries) {
        expect(html).toContain(`id="${entry.href.slice(1)}"`)
      }
    }
    expect(showcaseTocItems('molecules')).toContainEqual({
      href: '#styleguide-molecules-table-of-contents',
      label: 'TableOfContents',
    })
  })
})

afterEach(() => {
  cleanup()
  delete (window as { IntersectionObserver?: unknown }).IntersectionObserver
})
