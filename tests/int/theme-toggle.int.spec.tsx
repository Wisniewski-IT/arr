import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ThemeToggle } from '@/components/atoms/theme-toggle'

const originalMatchMedia = window.matchMedia

const mockSystemPreference = (dark: boolean) => {
  let matches = dark
  const listeners = new Set<EventListener>()
  const mediaQueryList = (query: string) =>
    ({
      addEventListener: (_type: string, listener: EventListener) => {
        if (query === '(prefers-color-scheme: dark)') {
          listeners.add(listener)
        }
      },
      addListener: (listener: EventListener) => {
        if (query === '(prefers-color-scheme: dark)') {
          listeners.add(listener)
        }
      },
      dispatchEvent: () => false,
      get matches() {
        return query === '(prefers-color-scheme: dark)' ? matches : false
      },
      media: query,
      onchange: null,
      removeEventListener: (_type: string, listener: EventListener) => {
        listeners.delete(listener)
      },
      removeListener: (listener: EventListener) => {
        listeners.delete(listener)
      },
    }) as MediaQueryList

  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: vi.fn((query: string) => mediaQueryList(query)),
    writable: true,
  })

  return {
    setDark(next: boolean) {
      matches = next
      listeners.forEach((listener) =>
        listener({ matches: next } as MediaQueryListEvent),
      )
    },
  }
}

const resetDom = () => {
  localStorage.clear()
  delete document.documentElement.dataset.theme
  delete document.documentElement.dataset.variant
  document.documentElement.lang = 'de'
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: originalMatchMedia,
    writable: true,
  })
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  resetDom()
})

describe('ThemeToggle', () => {
  it('initializes dark from a dark system preference and first activation stores explicit light', () => {
    mockSystemPreference(true)
    const { getByRole } = render(<ThemeToggle />)
    const button = getByRole('button', {
      name: 'Zum hellen Modus wechseln (aktuell dunkel, System)',
    })

    expect(button.hasAttribute('disabled')).toBe(false)
    expect(document.documentElement.dataset.theme).toBe('dark')

    fireEvent.click(button)

    expect(document.documentElement.dataset.theme).toBeUndefined()
    expect(localStorage.getItem('arr.theme')).toBe('light')
    expect(button.getAttribute('aria-label')).toBe(
      'Zum dunklen Modus wechseln (aktuell hell, Voreinstellung)',
    )
  })

  it('initializes light from a light system preference and first activation stores explicit dark', () => {
    mockSystemPreference(false)
    const { getByRole } = render(<ThemeToggle />)
    const button = getByRole('button', {
      name: 'Zum dunklen Modus wechseln (aktuell hell, System)',
    })

    expect(document.documentElement.dataset.theme).toBeUndefined()

    fireEvent.click(button)

    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('arr.theme')).toBe('dark')
    expect(button.getAttribute('aria-label')).toBe(
      'Zum hellen Modus wechseln (aktuell dunkel, Voreinstellung)',
    )
  })

  it('lets an explicit preset win over the system and restores it after remount', () => {
    mockSystemPreference(true)
    localStorage.setItem('arr.theme', 'light')
    const first = render(<ThemeToggle />)
    const button = first.getByRole('button', {
      name: 'Zum dunklen Modus wechseln (aktuell hell, Voreinstellung)',
    })

    expect(document.documentElement.dataset.theme).toBeUndefined()

    fireEvent.click(button)
    expect(localStorage.getItem('arr.theme')).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')

    first.unmount()
    const second = render(<ThemeToggle />)
    second.getByRole('button', {
      name: 'Zum hellen Modus wechseln (aktuell dunkel, Voreinstellung)',
    })
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('treats an invalid stored value as absent', () => {
    mockSystemPreference(false)
    localStorage.setItem('arr.theme', 'system')
    const { getByRole } = render(<ThemeToggle />)

    getByRole('button', {
      name: 'Zum dunklen Modus wechseln (aktuell hell, System)',
    })
    expect(document.documentElement.dataset.theme).toBeUndefined()
  })

  it('alternates only explicit light and dark states without exposing a system target', () => {
    mockSystemPreference(false)
    const { container, getByRole } = render(<ThemeToggle />)
    const button = getByRole('button')

    expect(button.getAttribute('type')).toBe('button')
    expect(container.querySelector('select')).toBeNull()
    expect(container.querySelector('option')).toBeNull()

    fireEvent.click(button)
    expect(localStorage.getItem('arr.theme')).toBe('dark')
    fireEvent.click(button)
    expect(localStorage.getItem('arr.theme')).toBe('light')
    fireEvent.click(button)
    expect(localStorage.getItem('arr.theme')).toBe('dark')

    expect(localStorage.getItem('arr.theme')).not.toBe('system')
    expect(button.textContent).not.toMatch(/system/i)
  })

  it('renders decorative icons hidden from assistive technology', () => {
    mockSystemPreference(false)
    const { getByRole } = render(<ThemeToggle />)
    const button = getByRole('button', {
      name: 'Zum dunklen Modus wechseln (aktuell hell, System)',
    })

    expect(button.querySelector('svg')?.getAttribute('aria-hidden')).toBe(
      'true',
    )
    expect(
      button.querySelector('.ripple')?.getAttribute('aria-hidden'),
    ).toBe('true')
  })

  it('uses the document language for the accessible name', () => {
    document.documentElement.lang = 'en'
    mockSystemPreference(false)
    const { getByRole } = render(<ThemeToggle />)

    getByRole('button', {
      name: 'Switch to dark mode (currently light, system)',
    })
  })

  it('follows system changes only while no explicit preset exists', () => {
    const system = mockSystemPreference(true)
    const { getByRole } = render(<ThemeToggle />)
    const button = getByRole('button')

    expect(document.documentElement.dataset.theme).toBe('dark')
    act(() => system.setDark(false))
    expect(document.documentElement.dataset.theme).toBeUndefined()
    expect(button.getAttribute('aria-label')).toContain('aktuell hell, System')

    fireEvent.click(button)
    expect(document.documentElement.dataset.theme).toBe('dark')
    act(() => system.setDark(true))
    expect(document.documentElement.dataset.theme).toBe('dark')
    act(() => system.setDark(false))
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('synchronizes companion toggle instances', () => {
    mockSystemPreference(false)
    const { getAllByRole } = render(
      <>
        <ThemeToggle />
        <ThemeToggle />
      </>,
    )
    const [first, second] = getAllByRole('button')

    fireEvent.click(first)

    expect(first.getAttribute('aria-label')).toBe(
      'Zum hellen Modus wechseln (aktuell dunkel, Voreinstellung)',
    )
    expect(second.getAttribute('aria-label')).toBe(
      'Zum hellen Modus wechseln (aktuell dunkel, Voreinstellung)',
    )
  })

  it('server-renders a disabled icon button that cannot change mode before hydration', () => {
    mockSystemPreference(false)
    const html = renderToString(<ThemeToggle />)

    expect(html).toContain('<button')
    expect(html).toContain('disabled')
    expect(html).toContain('aria-hidden="true"')
    expect(html).not.toContain('<select')
    expect(document.documentElement.dataset.theme).toBeUndefined()
  })

  it('keeps the disabled pre-hydration label independent of the document language', () => {
    document.documentElement.lang = 'en'
    mockSystemPreference(false)

    const html = renderToString(<ThemeToggle />)

    expect(html).toContain('aria-label="Farbschema wechseln"')
  })
})
