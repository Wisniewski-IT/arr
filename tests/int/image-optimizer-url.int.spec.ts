import sharp from 'sharp'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { GET } from '@/app/(frontend)/image/route'
import { internalImageOptimizerUrl } from '@/lib/image-optimizer-url'
import { getPayload } from '@/lib/payload'

vi.mock('@/payload.config', () => ({ default: {} }))
vi.mock('@/lib/payload', () => ({ getPayload: vi.fn() }))

const originalPort = process.env.PORT

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
  if (originalPort === undefined) {
    delete process.env.PORT
  } else {
    process.env.PORT = originalPort
  }
})

describe('internal image optimizer URL', () => {
  it('targets the same server over IPv4 loopback instead of the public request host', () => {
    delete process.env.PORT
    const url = internalImageOptimizerUrl({
      sourceUrl: '/api/media/file/avatar.jpg?v=source-hash',
      width: 64,
    })

    expect(url.protocol).toBe('http:')
    expect(url.hostname).toBe('127.0.0.1')
    expect(url.port).toBe('3000')
    expect(url.pathname).toBe('/_next/image')
    expect(url.searchParams.get('url')).toBe('/api/media/file/avatar.jpg?v=source-hash')
    expect(url.searchParams.get('w')).toBe('64')
    expect(url.searchParams.get('q')).toBe('75')
  })

  it('uses the port Next.js records for the running server', () => {
    process.env.PORT = '3210'
    const url = internalImageOptimizerUrl({ sourceUrl: '/api/media/file/avatar.jpg', width: 128 })

    expect(url.port).toBe('3210')
  })
})

describe('image derivative gateway regression', () => {
  it('does not reuse the externally terminated request origin for the internal optimizer call', async () => {
    const media = {
      alt: 'Fixture avatar',
      animationState: 'static',
      filename: 'avatar.jpg',
      hasAlpha: false,
      height: 240,
      id: 1,
      intrinsicHeight: 240,
      intrinsicWidth: 240,
      mediaKind: 'image',
      mimeType: 'image/jpeg',
      sourceHash: 'fixture-hash',
      updatedAt: '2026-01-01T00:00:00.000Z',
      url: '/api/media/file/avatar.jpg',
      visibility: 'public',
      width: 240,
    }
    vi.mocked(getPayload).mockResolvedValue({
      auth: vi.fn().mockResolvedValue({ user: null }),
      findByID: vi.fn().mockResolvedValue(media),
    } as never)

    const optimized = await sharp({
      create: { background: '#336699', channels: 3, height: 64, width: 64 },
    }).jpeg().toBuffer()
    const fetchMock = vi.fn().mockResolvedValue(new Response(new Uint8Array(optimized), {
      headers: { 'content-type': 'image/jpeg', etag: 'fixture' },
      status: 200,
    }))
    vi.stubGlobal('fetch', fetchMock)

    const response = await GET(new Request('https://witconsult.de/image?id=1&w=64'))

    expect(response.status).toBe(200)
    expect(fetchMock).toHaveBeenCalledOnce()
    const [optimizerUrl] = fetchMock.mock.calls[0] as [URL, RequestInit]
    expect(optimizerUrl.protocol).toBe('http:')
    expect(optimizerUrl.hostname).toBe('127.0.0.1')
    expect(optimizerUrl.searchParams.get('url')).toBe('/api/media/file/avatar.jpg?v=fixture-hash')
  })
})
