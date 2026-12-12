'use client'

import { useEffect } from 'react'

const MAX_STYLE_CLASSES = 40

const updateRenderedStyles = (root: HTMLElement) => {
  const output = root.querySelector<HTMLElement>('.component-preview-styles')
  if (!output) {
    return
  }

  const classes: string[] = []
  const seen = new Set<string>()
  let truncated = false
  const addElement = (element: Element) => {
    if (element.closest('.rich-tooltip-content')) {
      return
    }
    for (const className of Array.from(element.classList)) {
      if (seen.has(className)) {
        continue
      }
      if (classes.length >= MAX_STYLE_CLASSES) {
        truncated = true
        continue
      }
      seen.add(className)
      classes.push(className)
    }
  }

  const contentChildren = Array.from(root.children).filter(
    (child) => !child.classList.contains('rich-tooltip-content'),
  )
  for (const child of contentChildren) {
    addElement(child)
    for (const descendant of Array.from(child.querySelectorAll('[class]'))) {
      addElement(descendant)
    }
  }

  const firstElement = contentChildren[0]
  output.textContent = classes.length
    ? `${classes.join(' ')}${truncated ? ' …' : ''}`
    : firstElement
      ? `element: <${firstElement.tagName.toLowerCase()}>`
      : 'no rendered element'
}

const previewRoot = (target: EventTarget | null) =>
  target instanceof Element ? target.closest<HTMLElement>('[data-component-preview]') : null

export const ComponentPreviewObserver = () => {
  useEffect(() => {
    const roots = Array.from(document.querySelectorAll<HTMLElement>('[data-component-preview]'))
    for (const root of roots) {
      updateRenderedStyles(root)
      const focusable = root.querySelector(
        'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary, [tabindex]:not([tabindex="-1"])',
      )
      if (!focusable) {
        root.tabIndex = 0
      }
    }

    const update = (event: Event) => {
      const root = previewRoot(event.target)
      if (root) {
        updateRenderedStyles(root)
      }
    }
    document.addEventListener('focusin', update)
    document.addEventListener('mouseover', update)
    document.addEventListener('touchstart', update, { passive: true })
    return () => {
      document.removeEventListener('focusin', update)
      document.removeEventListener('mouseover', update)
      document.removeEventListener('touchstart', update)
    }
  }, [])

  return null
}
