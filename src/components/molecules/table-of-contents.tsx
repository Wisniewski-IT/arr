'use client'

import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react'

import { cx } from '@/lib/cx'

import { Icon } from '../atoms/icon'
import { Link } from '../atoms/link'

export type TableOfContentsItem = {
  href: `#${string}`
  label: string
  level?: 2 | 3
}

const subscribeBackTop = (callback: () => void) => {
  window.addEventListener('scroll', callback, { passive: true })
  window.addEventListener('resize', callback)
  return () => {
    window.removeEventListener('scroll', callback)
    window.removeEventListener('resize', callback)
  }
}

const backTopVisible = () => window.scrollY > window.innerHeight
const backTopVisibleServer = () => false

const scrollToTop = () => {
  window.scrollTo({
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'instant'
      : 'smooth',
    top: 0,
  })
}

export const TableOfContents = ({
  backToTopLabel = 'Back to top',
  className,
  items,
  showBackToTop = true,
  title = 'On this page',
}: {
  backToTopLabel?: string
  className?: string
  items: TableOfContentsItem[]
  showBackToTop?: boolean
  title?: string
}) => {
  const entries = useMemo(
    () => items.map((item) => ({ ...item, id: item.href.slice(1) })),
    [items],
  )
  const [activeId, setActiveId] = useState(entries[0]?.id)
  const showBackTop = useSyncExternalStore(
    subscribeBackTop,
    backTopVisible,
    backTopVisibleServer,
  )

  useEffect(() => {
    if (!('IntersectionObserver' in window)) {
      return
    }
    const observer = new IntersectionObserver(
      (observed) => {
        const visible = observed
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) => a.boundingClientRect.top - b.boundingClientRect.top,
          )
        if (visible[0]) {
          setActiveId(visible[0].target.id)
        }
      },
      { rootMargin: '-180px 0px -60% 0px' },
    )
    for (const entry of entries) {
      const target = entry.id ? document.getElementById(entry.id) : null
      if (target) {
        observer.observe(target)
      }
    }
    return () => observer.disconnect()
  }, [entries])

  if (items.length === 0) {
    return null
  }

  return (
    <aside className={cx('toc', className)}>
      <nav aria-label={title} className="toc-nav">
        <h2 className="toc-title">{title}</h2>
        <ul className="toc-list">
          {entries.map((entry) => (
            <li className="toc-item" key={entry.href}>
              <Link
                aria-current={activeId === entry.id ? 'location' : undefined}
                className={cx(
                  'toc-link',
                  entry.level === 3 && 'toc-link-nested',
                )}
                href={entry.href}
                onClick={() => setActiveId(entry.id)}
              >
                {entry.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {showBackToTop ? (
        <button
          className="toc-back-top"
          onClick={scrollToTop}
          style={{ visibility: showBackTop ? 'visible' : 'hidden' }}
          type="button"
        >
          <span className="toc-back-top-icon">
            <Icon name="circle-arrow-up" />
          </span>
          {backToTopLabel}
        </button>
      ) : null}
    </aside>
  )
}
