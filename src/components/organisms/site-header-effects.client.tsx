'use client'

import { useEffect } from 'react'

// Client effects for the shell.css navbar contract: .is-scrolled compacts
// the sticky bar once the page scrolls; open submenu bands are marked
// .is-wrapped when their items wrap onto extra rows so the ghost offset
// can be switched off (shell.css .band-ghosts). Sticky per open — resize
// re-evaluates. Lives outside the server-rendered header because script
// tags inside React components never execute on client navigation.
export const SiteHeaderEffects = () => {
  useEffect(() => {
    const header = document.querySelector('.site-header')
    const refreshScrolled = () => {
      if (header) {
        header.classList.toggle('is-scrolled', window.scrollY > 0)
      }
    }
    refreshScrolled()

    let pending = false
    const refresh = () => {
      pending = false
      const uls = document.querySelectorAll('.site-nav li > ul')
      for (const ul of Array.from(uls)) {
        if (!(ul as HTMLElement).offsetHeight) {
          continue
        }
        const kids = ul.children
        let wrapped = false
        for (let j = 1; j < kids.length; j++) {
          if ((kids[j] as HTMLElement).offsetTop !== (kids[0] as HTMLElement).offsetTop) {
            wrapped = true
            break
          }
        }
        if (wrapped) {
          ul.classList.add('is-wrapped')
        }
      }
    }
    const schedule = () => {
      if (!pending) {
        pending = true
        requestAnimationFrame(refresh)
      }
    }
    const onMouseOver = (event: MouseEvent) => {
      const target = event.target as Element | null
      if (target?.closest?.('.site-nav')) {
        schedule()
      }
    }
    const onResize = () => {
      document
        .querySelectorAll('.site-nav li > ul.is-wrapped')
        .forEach((ul) => ul.classList.remove('is-wrapped'))
      schedule()
    }

    document.addEventListener('mouseover', onMouseOver)
    document.addEventListener('focusin', schedule)
    window.addEventListener('scroll', refreshScrolled, { passive: true })
    window.addEventListener('resize', onResize)
    return () => {
      document.removeEventListener('mouseover', onMouseOver)
      document.removeEventListener('focusin', schedule)
      window.removeEventListener('scroll', refreshScrolled)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  return null
}
