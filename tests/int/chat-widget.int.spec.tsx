import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ChatWidget } from '@/app/(frontend)/chat-widget'

const TITLE = 'Assistent'
const DISCLOSURE = 'Sie chatten mit einem KI-Assistenten.'
const GREETING = 'Wie kann ich helfen?'

let fetchMock: ReturnType<typeof vi.fn>

const renderWidget = () =>
  render(
    <ChatWidget disclosure={DISCLOSURE} greeting={GREETING} title={TITLE} />,
  )

const openPanel = () => {
  fireEvent.click(screen.getByRole('button', { name: `Chat mit ${TITLE} öffnen` }))
}

const typeAndSend = (text: string) => {
  const input = screen.getByRole('textbox', { name: 'Nachricht' })
  fireEvent.change(input, { target: { value: text } })
  fireEvent.submit(input.closest('form')!)
}

describe('ChatWidget', () => {
  beforeEach(() => {
    localStorage.clear()
    // jsdom does not implement Element.scrollTo — the widget only scrolls
    // the message list, which these tests do not assert.
    window.HTMLElement.prototype.scrollTo = vi.fn()
    fetchMock = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ reply: 'Antwort vom Backend' }), {
          headers: { 'Content-Type': 'application/json' },
          status: 200,
        }),
      ),
    )
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('renders the avatar image on assistant messages but not on visitor messages', async () => {
    render(
      <ChatWidget
        avatar="/claudia-avatar.png"
        disclosure={DISCLOSURE}
        greeting={GREETING}
        title={TITLE}
      />,
    )
    openPanel()
    typeAndSend('Hallo')
    await waitFor(() => {
      expect(screen.getByText('Antwort vom Backend')).toBeTruthy()
    })
    const avatars = Array.from(
      document.querySelectorAll('.chat-bubble .avatar img'),
    ) as HTMLImageElement[]
    expect(avatars.length).toBeGreaterThan(0)
    expect(
      avatars.every((img) => img.getAttribute('src')?.includes('claudia-avatar')),
    ).toBe(true)
    const ownBubble = document.querySelector('.chat-bubble-own')
    expect(ownBubble?.querySelector('.avatar img')).toBeNull()
  })

  it('falls back to initials when no avatar is configured', () => {
    renderWidget()
    openPanel()
    expect(document.querySelector('.chat-bubble .avatar img')).toBeNull()
    expect(document.querySelector('.chat-bubble .avatar')?.textContent).toBe('A')
  })

  it('renders only the open control until activated', () => {
    renderWidget()
    expect(
      screen.getByRole('button', { name: `Chat mit ${TITLE} öffnen` }),
    ).toBeTruthy()
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('shows the AI disclosure as the first message on first open', () => {
    renderWidget()
    openPanel()
    const texts = document.querySelectorAll('.chat-bubble-text')
    expect(texts[0]?.textContent).toBe(DISCLOSURE)
    expect(texts[1]?.textContent).toBe(GREETING)
    expect(
      screen.getByRole('button', { name: 'Chat schließen' }),
    ).toBeTruthy()
    expect(screen.getByRole('textbox', { name: 'Nachricht' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Senden' })).toBeTruthy()
  })

  it('omits the greeting when unset', () => {
    render(<ChatWidget disclosure={DISCLOSURE} title={TITLE} />)
    openPanel()
    const texts = document.querySelectorAll('.chat-bubble-text')
    expect(texts.length).toBe(1)
    expect(texts[0]?.textContent).toBe(DISCLOSURE)
  })

  it('does not duplicate intro messages when reopened', () => {
    renderWidget()
    openPanel()
    fireEvent.click(screen.getByRole('button', { name: 'Chat schließen' }))
    openPanel()
    expect(document.querySelectorAll('.chat-bubble-text').length).toBe(2)
  })

  it('closes the panel while keeping the open control available', () => {
    renderWidget()
    openPanel()
    fireEvent.click(screen.getByRole('button', { name: 'Chat schließen' }))
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(
      screen.getByRole('button', { name: `Chat mit ${TITLE} öffnen` }),
    ).toBeTruthy()
  })

  it('keeps the send control disabled for empty or whitespace input', () => {
    renderWidget()
    openPanel()
    const send = screen.getByRole('button', { name: 'Senden' }) as HTMLButtonElement
    expect(send.disabled).toBe(true)
    const input = screen.getByRole('textbox', { name: 'Nachricht' })
    fireEvent.change(input, { target: { value: '   ' } })
    expect(send.disabled).toBe(true)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('sends the message, echoes it immediately and renders the reply', async () => {
    renderWidget()
    openPanel()
    typeAndSend('Hallo Assistent')

    // own message echoed immediately, input cleared
    const ownTexts = Array.from(
      document.querySelectorAll('.chat-bubble-own .chat-bubble-text'),
    ).map((node) => node.textContent)
    expect(ownTexts).toContain('Hallo Assistent')
    expect(
      (screen.getByRole('textbox', { name: 'Nachricht' }) as HTMLInputElement)
        .value,
    ).toBe('')

    await waitFor(() => {
      const texts = Array.from(
        document.querySelectorAll('.chat-bubble-text'),
      ).map((node) => node.textContent)
      expect(texts).toContain('Antwort vom Backend')
    })

    const [, init] = fetchMock.mock.calls[0]
    const sent = JSON.parse(init.body as string)
    expect(sent.chatInput).toBe('Hallo Assistent')
    expect(sent.sessionId).toBeTruthy()
    expect(sent.metadata).toEqual({ page: '/' })
  })

  it('persists one session id across messages in localStorage', async () => {
    renderWidget()
    openPanel()
    typeAndSend('erste')
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    typeAndSend('zweite')
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2))

    const first = JSON.parse(fetchMock.mock.calls[0][1].body as string)
    const second = JSON.parse(fetchMock.mock.calls[1][1].body as string)
    expect(first.sessionId).toBe(second.sessionId)
    expect(localStorage.getItem('arr.chat.session')).toBe(first.sessionId)
  })

  it('locks the send control while a request is in flight', async () => {
    let release!: (value: Response) => void
    fetchMock.mockImplementationOnce(
      () =>
        new Promise<Response>((resolve) => {
          release = resolve
        }),
    )
    renderWidget()
    openPanel()
    typeAndSend('warte')

    await waitFor(() =>
      expect(document.querySelector('.chat-widget-typing')).toBeTruthy(),
    )
    const send = screen.getByRole('button', { name: 'Senden' }) as HTMLButtonElement
    expect(send.disabled).toBe(true)

    await act(async () => {
      release(
        new Response(JSON.stringify({ reply: 'fertig' }), {
          headers: { 'Content-Type': 'application/json' },
          status: 200,
        }),
      )
    })
    await waitFor(() =>
      expect(document.querySelector('.chat-widget-typing')).toBeNull(),
    )
  })

  it('shows a generic error without internals when the request fails', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('ECONNREFUSED 10.0.0.1'))
    renderWidget()
    openPanel()
    typeAndSend('kaputt')
    await waitFor(() =>
      expect(document.querySelector('.chat-widget-error')).toBeTruthy(),
    )
    const error = document.querySelector('.chat-widget-error')!.textContent!
    expect(error).not.toContain('ECONNREFUSED')
    expect(error).not.toContain('10.0.0.1')
  })

  it('shows a generic error when the server responds with an error status', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ error: 'rate limit exceeded' }), {
        headers: { 'Content-Type': 'application/json' },
        status: 429,
      }),
    )
    renderWidget()
    openPanel()
    typeAndSend('zu viel')
    await waitFor(() =>
      expect(document.querySelector('.chat-widget-error')).toBeTruthy(),
    )
    const error = document.querySelector('.chat-widget-error')!.textContent!
    expect(error).not.toContain('rate limit exceeded')
  })

  it('does not poll or fetch before the first visitor message', () => {
    renderWidget()
    openPanel()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
