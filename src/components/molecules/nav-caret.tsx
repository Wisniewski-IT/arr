'use client'

import React, { useEffect, useRef, useState } from 'react'

// Split submenu trigger (shell.css contract: `.nav-caret` button next to the
// link). Toggles `.is-open` on the parent `li` for non-hover interaction;
// hover/keyboard-visible focus open the band without JS; mouse leave closes it.
export function NavCaret({ label }: { label: string }) {
  const [open, setOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const item = buttonRef.current?.closest('li')
    if (!item) return undefined
    const closeOnMouseLeave = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      const activeElement = item.ownerDocument.activeElement
      if (
        activeElement instanceof HTMLElement &&
        item.contains(activeElement) &&
        activeElement.matches(':focus-visible')
      ) {
        return
      }
      item.classList.remove('is-open')
      setOpen(false)
    }
    item.addEventListener('pointerleave', closeOnMouseLeave)
    return () => item.removeEventListener('pointerleave', closeOnMouseLeave)
  }, [])

  return (
    <button
      aria-expanded={open}
      aria-label={`${label}: Untermenü`}
      className="nav-caret"
      onClick={(event) => {
        const next = !open
        setOpen(next)
        event.currentTarget.closest('li')?.classList.toggle('is-open', next)
      }}
      ref={buttonRef}
      type="button"
    />
  )
}
