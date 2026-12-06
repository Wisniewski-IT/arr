'use client'

import { useEffect } from 'react'

// Draft previews mark removed words with <del>. They render collapsed to
// a "[ - ]" marker (see styles.css); a click toggles the full removed
// text. <del> appears only in diff markup, so a delegated listener is
// enough — no wrapper markup in the rich-text converter.
export function DiffToggle() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const del =
        event.target instanceof Element
          ? event.target.closest('del')
          : null
      if (del) {
        event.preventDefault()
        del.classList.toggle('diff-expanded')
      }
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])
  return null
}
