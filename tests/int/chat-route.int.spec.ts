import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { POST } from '@/app/(frontend)/api/chat/route'

const WEBHOOK_URL = 'https://n8n.example.org/webhook/chat/test'
const WEBHOOK_SECRET = 'test-secret'

function makeRequest(body: unknown, headers: Record<string, string> = {}) {
  return new Request('https://site.example/api/chat', {
    body: typeof body === 'string' ? body : JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', ...headers },
    method: 'POST',
  })
}

let fetchMock: ReturnType<typeof vi.fn>
let seq = 0
const session = () => `test-session-${(seq += 1)}`

describe('POST /api/chat', () => {
  beforeEach(() => {
    process.env.CHAT_WEBHOOK_URL = WEBHOOK_URL
    process.env.CHAT_WEBHOOK_SECRET = WEBHOOK_SECRET
    fetchMock = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ output: 'Hallo!' }), {
          headers: { 'Content-Type': 'application/json' },
          status: 200,
        }),
      ),
    )
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    delete process.env.CHAT_WEBHOOK_URL
    delete process.env.CHAT_WEBHOOK_SECRET
    vi.unstubAllGlobals()
  })

  it('returns 404 when CHAT_WEBHOOK_URL is unset', async () => {
    delete process.env.CHAT_WEBHOOK_URL
    const res = await POST(
      makeRequest({ chatInput: 'hi', sessionId: session() }),
    )
    expect(res.status).toBe(404)
  })

  it('forwards Chat-Trigger-shaped payload with Bearer secret', async () => {
    const res = await POST(
      makeRequest({
        chatInput: 'Was bietet ihr an?',
        metadata: { page: '/leistungen' },
        sessionId: session(),
      }),
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ reply: 'Hallo!' })
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe(WEBHOOK_URL)
    expect(init.headers.Authorization).toBe(`Bearer ${WEBHOOK_SECRET}`)
    const sent = JSON.parse(init.body)
    expect(sent).toMatchObject({
      action: 'sendMessage',
      chatInput: 'Was bietet ihr an?',
      metadata: { page: '/leistungen' },
    })
    expect(sent.sessionId).toMatch(/^test-session-/)
  })

  it('accepts array and plain-text upstream replies', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify([{ output: 'eins' }, { output: 'zwei' }]), {
        status: 200,
      }),
    )
    let res = await POST(
      makeRequest({ chatInput: 'a', sessionId: session() }),
    )
    expect(await res.json()).toEqual({ reply: 'eins' })

    fetchMock.mockResolvedValueOnce(new Response('plain ok', { status: 200 }))
    res = await POST(makeRequest({ chatInput: 'b', sessionId: session() }))
    expect(await res.json()).toEqual({ reply: 'plain ok' })
  })

  it('rejects invalid payloads', async () => {
    for (const body of [
      'not json{',
      {},
      { chatInput: '', sessionId: session() },
      { chatInput: 'x'.repeat(2001), sessionId: session() },
      { chatInput: 'hi' },
      { chatInput: 'hi', sessionId: 'x'.repeat(101) },
    ]) {
      const res = await POST(makeRequest(body))
      expect(res.status).toBe(400)
    }
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rate-limits after the per-session window cap', async () => {
    const sid = session()
    for (let i = 0; i < 20; i += 1) {
      const res = await POST(makeRequest({ chatInput: 'x', sessionId: sid }))
      expect(res.status).toBe(200)
    }
    const res = await POST(makeRequest({ chatInput: 'x', sessionId: sid }))
    expect(res.status).toBe(429)
  })

  it('rate-limits rotated sessions after the per-IP window cap', async () => {
    const ip = '198.51.100.10'
    for (let i = 0; i < 100; i += 1) {
      const res = await POST(
        makeRequest(
          { chatInput: 'x', sessionId: session() },
          { 'x-forwarded-for': `203.0.113.${i}, ${ip}` },
        ),
      )
      expect(res.status).toBe(200)
    }
    const res = await POST(
      makeRequest(
        { chatInput: 'x', sessionId: session() },
        { 'x-forwarded-for': `203.0.113.200, ${ip}` },
      ),
    )
    expect(res.status).toBe(429)
    expect(fetchMock).toHaveBeenCalledTimes(100)
  })

  it('keeps per-IP buckets independent', async () => {
    const res = await POST(
      makeRequest(
        { chatInput: 'x', sessionId: session() },
        { 'x-forwarded-for': '198.51.100.11' },
      ),
    )
    expect(res.status).toBe(200)
  })

  it('maps upstream failure to 502', async () => {
    fetchMock.mockResolvedValueOnce(new Response('boom', { status: 500 }))
    const res = await POST(
      makeRequest({ chatInput: 'hi', sessionId: session() }),
    )
    expect(res.status).toBe(502)
  })

  it('maps empty upstream reply to 502', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ other: 1 }), { status: 200 }),
    )
    const res = await POST(
      makeRequest({ chatInput: 'hi', sessionId: session() }),
    )
    expect(res.status).toBe(502)
  })

  it('maps a network-level upstream failure to 502 without internals', async () => {
    fetchMock.mockRejectedValueOnce(
      new TypeError('connect ECONNREFUSED 10.0.0.1'),
    )
    const res = await POST(
      makeRequest({ chatInput: 'hi', sessionId: session() }),
    )
    expect(res.status).toBe(502)
    const text = JSON.stringify(await res.json())
    expect(text).not.toContain('ECONNREFUSED')
    expect(text).not.toContain('10.0.0.1')
  })

  it('passes an abort signal upstream for the timeout', async () => {
    const res = await POST(
      makeRequest({ chatInput: 'hi', sessionId: session() }),
    )
    expect(res.status).toBe(200)
    const [, init] = fetchMock.mock.calls[0]
    expect(init.signal).toBeInstanceOf(AbortSignal)
  })

  it('caps concurrent upstream requests at five', async () => {
    const deferreds: Array<{ resolve: (value: Response) => void }> = []
    fetchMock.mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          deferreds.push({ resolve })
        }),
    )
    const fire = (n: number) =>
      POST(
        makeRequest(
          { chatInput: 'x', sessionId: session() },
          { 'x-forwarded-for': `192.0.2.${n}` },
        ),
      )
    const pending = [1, 2, 3, 4, 5].map(fire)
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(5))

    const sixth = await fire(6)
    expect(sixth.status).toBe(429)
    expect(fetchMock).toHaveBeenCalledTimes(5)

    for (const deferred of deferreds) {
      deferred.resolve(
        new Response(JSON.stringify({ output: 'ok' }), { status: 200 }),
      )
    }
    const results = await Promise.all(pending)
    for (const res of results) {
      expect(res.status).toBe(200)
    }
  })

  it('forwards metadata at exactly 2048 serialized UTF-8 bytes', async () => {
    const overhead = new TextEncoder().encode(
      JSON.stringify({ pad: '' }),
    ).length
    const metadata = { pad: 'a'.repeat(2048 - overhead) }
    const res = await POST(
      makeRequest({ chatInput: 'hi', metadata, sessionId: session() }),
    )
    expect(res.status).toBe(200)
    const sent = JSON.parse(fetchMock.mock.calls[0][1].body as string)
    expect(sent.metadata).toEqual(metadata)
  })

  it('drops metadata whose UTF-8 bytes exceed 2048 even when UTF-16 length fits', async () => {
    // 10 bytes overhead for {"pad":""}; 2034 ASCII + 2 emoji =
    // 2038 UTF-16 units (fits a naive .length check) but 2052 UTF-8 bytes.
    const metadata = { pad: `${'a'.repeat(2034)}😀😀` }
    expect(JSON.stringify(metadata).length).toBeLessThanOrEqual(2048)
    expect(
      new TextEncoder().encode(JSON.stringify(metadata)).length,
    ).toBeGreaterThan(2048)
    const res = await POST(
      makeRequest({ chatInput: 'hi', metadata, sessionId: session() }),
    )
    expect(res.status).toBe(200)
    const sent = JSON.parse(fetchMock.mock.calls[0][1].body as string)
    expect(sent.metadata).toBeUndefined()
  })

  it('drops non-object and null metadata without rejecting the message', async () => {
    for (const metadata of ['text', 42, null]) {
      const res = await POST(
        makeRequest({ chatInput: 'hi', metadata, sessionId: session() }),
      )
      expect(res.status).toBe(200)
      const sent = JSON.parse(fetchMock.mock.calls.at(-1)![1].body as string)
      expect(sent.metadata).toBeUndefined()
    }
    const res = await POST(
      makeRequest({
        chatInput: 'hi',
        metadata: { page: '/x' },
        sessionId: session(),
      }),
    )
    expect(res.status).toBe(200)
    const sent = JSON.parse(fetchMock.mock.calls.at(-1)![1].body as string)
    expect(sent.metadata).toEqual({ page: '/x' })
  })

  it('resets the session window after one hour', async () => {
    vi.useFakeTimers()
    try {
      const sid = session()
      const ip = '198.51.100.20'
      const req = () =>
        makeRequest(
          { chatInput: 'x', sessionId: sid },
          { 'x-forwarded-for': ip },
        )
      for (let i = 0; i < 20; i += 1) {
        expect((await POST(req())).status).toBe(200)
      }
      expect((await POST(req())).status).toBe(429)
      vi.setSystemTime(Date.now() + 61 * 60 * 1000)
      expect((await POST(req())).status).toBe(200)
    } finally {
      vi.useRealTimers()
    }
  })
})
