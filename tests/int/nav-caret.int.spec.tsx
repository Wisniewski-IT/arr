import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { NavCaret } from '@/components/molecules/nav-caret'

const renderCaret = () =>
  render(
    <ul>
      <li>
        <div className="nav-item">
          Home
          <NavCaret label="Home" />
        </div>
        <ul>
          <li>Submenu</li>
        </ul>
      </li>
    </ul>,
  )

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('NavCaret', () => {
  it('closes the toggled submenu when the mouse leaves the whole nav item', () => {
    const { getByRole, container } = renderCaret()
    const button = getByRole('button', { name: 'Home: Untermenü' })
    const item = container.querySelector('li')
    expect(item).not.toBeNull()

    fireEvent.click(button)
    expect(button.getAttribute('aria-expanded')).toBe('true')
    expect(item?.classList.contains('is-open')).toBe(true)

    fireEvent.pointerLeave(item as Element, { pointerType: 'mouse' })
    expect(button.getAttribute('aria-expanded')).toBe('false')
    expect(item?.classList.contains('is-open')).toBe(false)
  })

  it('keeps the toggled submenu open while keyboard focus stays inside', () => {
    const { getByRole, container } = renderCaret()
    const button = getByRole('button', { name: 'Home: Untermenü' })
    const item = container.querySelector('li')
    expect(item).not.toBeNull()
    vi
      .spyOn(button, 'matches')
      .mockImplementation((selector) => selector === ':focus-visible')

    button.focus()
    fireEvent.click(button)
    fireEvent.pointerLeave(item as Element, { pointerType: 'mouse' })

    expect(button.getAttribute('aria-expanded')).toBe('true')
    expect(item?.classList.contains('is-open')).toBe(true)
  })

  it('keeps the toggled submenu open for non-mouse pointer leaves', () => {
    const { getByRole, container } = renderCaret()
    const button = getByRole('button', { name: 'Home: Untermenü' })
    const item = container.querySelector('li')
    expect(item).not.toBeNull()

    fireEvent.click(button)
    fireEvent.pointerLeave(item as Element, { pointerType: 'touch' })

    expect(button.getAttribute('aria-expanded')).toBe('true')
    expect(item?.classList.contains('is-open')).toBe(true)
  })
})
