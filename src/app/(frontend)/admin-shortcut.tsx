'use client'

import { useEffect } from 'react'

// Editor easter egg: triple-clicking the site logo on the homepage in
// rapid succession navigates to /admin. Homepage-only per decision —
// deeper pages keep the logo's normal home-link behavior undisturbed.
// Capture-phase listener: intercepts the third click before Next's
// client router sees it. In-memory counting is sufficient — clicking
// the logo while already on the homepage never unloads the document
// (same-URL navigation is a soft scroll-to-top at most).
export function AdminShortcut() {
  useEffect(() => {
    const WINDOW_MS = 1500
    const clicks: number[] = []
    // `/` plus single-segment locale roots (/en, /de) count as the
    // starting page; localized homes are unprefixed per content tree
    const isHome = (path: string) => path === '/' || /^\/[a-z]{2}\/?$/.test(path)
    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null
      if (!target?.closest?.('.nav-brand .site-name')) {
        return
      }
      if (!isHome(window.location.pathname)) {
        return
      }
      const now = Date.now()
      clicks.push(now)
      while (clicks.length > 0 && now - clicks[0] > WINDOW_MS) {
        clicks.shift()
      }
      if (clicks.length >= 3) {
        clicks.length = 0
        event.preventDefault()
        event.stopPropagation()
        window.location.href = '/admin'
      }
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [])
  return null
}
