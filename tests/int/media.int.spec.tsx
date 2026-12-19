import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'

import { Avatar } from '@/components/atoms/avatar'
import { Img } from '@/components/atoms/image'
import { Figure } from '@/components/molecules/figure'
import { LeadSection } from '@/components/organisms/lead-section'
import { OnboardingStep } from '@/components/organisms/onboarding-step'
import { PageHero } from '@/components/organisms/page-hero'
import { populateImageMetadata } from '@/hooks/imageMetadata'
import { OPTIMIZER_WIDTHS } from '@/lib/image-widths'
import {
  createMediaReferenceScan,
  extractAgentAvatarReferences,
  extractArrMediaUrlReferences,
  extractLexicalUploadReferences,
} from '@/lib/media-visibility'
import {
  faviconLinkProps,
  fixedImageDescriptor,
  fluidImageDescriptor,
  type MediaWithImageMetadata,
} from '@/lib/media'

const media = (over: Partial<MediaWithImageMetadata> = {}): MediaWithImageMetadata =>
  ({
    alt: 'Fixture image',
    animationState: 'static',
    filename: 'fixture.jpg',
    hasAlpha: false,
    height: 1200,
    id: 1,
    mimeType: 'image/jpeg',
    url: '/api/media/file/fixture.jpg',
    width: 2400,
    ...over,
  }) as MediaWithImageMetadata

const widthCandidates = (srcSet?: string) =>
  (srcSet ?? '').split(', ').filter(Boolean).map((candidate) => {
    const [url, descriptor] = candidate.split(' ')
    return { descriptor, url, width: Number(descriptor.replace(/w$/, '')) }
  })

const optimizerWidths = (srcSet?: string) =>
  widthCandidates(srcSet)
    .map((candidate) => /[?&]w=(\d+)/.exec(candidate.url)?.[1])
    .filter(Boolean)
    .map(Number)

describe('fluid responsive media descriptors', () => {
  it('emits ascending deduplicated allowlisted width candidates for a wide static source', () => {
    const descriptor = fluidImageDescriptor(media(), 'body-figure')
    expect(descriptor).toBeTruthy()
    const candidates = widthCandidates(descriptor?.srcSet)
    expect(candidates.map((candidate) => candidate.width)).toEqual([480, 768, 960, 1280, 1600, 1920])
    expect(new Set(candidates.map((candidate) => candidate.width)).size).toBe(candidates.length)
    expect(optimizerWidths(descriptor?.srcSet).every((width) => OPTIMIZER_WIDTHS.includes(width))).toBe(true)
    expect(candidates.every((candidate) => candidate.width <= 2400)).toBe(true)
    expect(descriptor?.sizes).toBe('(min-width: 60rem) 912px, calc(100vw - 48px)')
    expect(descriptor?.src).toContain('w=960')
    expect(descriptor?.width).toBe(2400)
    expect(descriptor?.height).toBe(1200)
    expect(descriptor?.loading).toBe('lazy')
    expect(descriptor?.fetchPriority).toBe('auto')
  })

  it('uses eager/high priority for LCP heroes', () => {
    const descriptor = fluidImageDescriptor(media({ height: 1500, width: 3000 }), 'page-hero')
    expect(descriptor?.loading).toBe('eager')
    expect(descriptor?.fetchPriority).toBe('high')
    expect(widthCandidates(descriptor?.srcSet).map((candidate) => candidate.width)).toContain(2560)
  })

  it('appends the exact natural-width terminal original for narrow sources without upscaling', () => {
    const descriptor = fluidImageDescriptor(
      media({ filename: 'narrow.jpg', height: 350, url: '/api/media/file/narrow.jpg', width: 700 }),
      'body-figure',
    )
    const candidates = widthCandidates(descriptor?.srcSet)
    expect(candidates.map((candidate) => candidate.width)).toEqual([480, 700])
    expect(candidates[1].url).toBe('/api/media/file/narrow.jpg')
    expect(candidates[1].url).not.toContain('/_next/image')
    expect(descriptor?.sizes).toBe('(min-width: 748px) 700px, calc(100vw - 48px)')
    expect(descriptor?.src).toBe('/api/media/file/narrow.jpg')
  })

  it('uses the natural-width maximum when the next ladder rung would upscale beyond a context requirement', () => {
    const descriptor = fluidImageDescriptor(
      media({ filename: 'middle.jpg', height: 750, url: '/api/media/file/middle.jpg', width: 1500 }),
      'post-card-media-3',
    )
    const candidates = widthCandidates(descriptor?.srcSet)
    expect(candidates.map((candidate) => candidate.width)).toEqual([480, 768, 960, 1280, 1500])
    expect(candidates.at(-1)?.url).toBe('/api/media/file/middle.jpg')
  })

  it('keeps original dimensions as aspect-ratio metadata', () => {
    const descriptor = fluidImageDescriptor(media({ height: 900, width: 1800 }), 'body-figure')
    expect(descriptor?.width).toBe(1800)
    expect(descriptor?.height).toBe(900)
    expect((descriptor?.width ?? 0) / (descriptor?.height ?? 1)).toBe(2)
  })

  it('falls back to a controlled original when intrinsic metadata is missing', () => {
    const descriptor = fluidImageDescriptor(media({ height: null, width: null } as Partial<MediaWithImageMetadata>), 'body-figure')
    expect(descriptor?.src).toBe('/api/media/file/fixture.jpg')
    expect(descriptor?.srcSet).toBeUndefined()
    expect(descriptor?.sizes).toBeUndefined()
  })
})

describe('format, animation and type safety', () => {
  it('bypasses raster candidates for SVG vector originals', () => {
    const descriptor = fluidImageDescriptor(
      media({ filename: 'mark.svg', mimeType: 'image/svg+xml', url: '/api/media/file/mark.svg' }),
      'body-figure',
    )
    expect(descriptor?.src).toBe('/api/media/file/mark.svg')
    expect(descriptor?.srcSet).toBeUndefined()
  })

  it('bypasses raster candidates for ICO resources', () => {
    const descriptor = fluidImageDescriptor(
      media({ filename: 'favicon.ico', mimeType: 'image/x-icon', url: '/api/media/file/favicon.ico' }),
      'body-figure',
    )
    expect(descriptor?.src).toBe('/api/media/file/favicon.ico')
    expect(descriptor?.srcSet).toBeUndefined()
  })

  it('does not emit runtime width candidates for unknown animation state', () => {
    const descriptor = fluidImageDescriptor(
      media({ animationState: 'unknown', mimeType: 'image/png' }),
      'body-figure',
    )
    expect(descriptor?.srcSet).toBeUndefined()
  })

  it('emits candidates for verified static raster input', () => {
    const descriptor = fluidImageDescriptor(
      media({ animationState: 'static', mimeType: 'image/png' }),
      'body-figure',
    )
    expect(descriptor?.srcSet).toBeTruthy()
  })

  it('suppresses unsafe WebP/AVIF JPEG downlevel candidates when alpha is meaningful or unknown', () => {
    for (const hasAlpha of [true, null, undefined]) {
      const descriptor = fluidImageDescriptor(
        media({ hasAlpha, mimeType: 'image/webp' }),
        'body-figure',
      )
      expect(descriptor?.srcSet).toBeUndefined()
    }
    const opaque = fluidImageDescriptor(
      media({ hasAlpha: false, mimeType: 'image/webp' }),
      'body-figure',
    )
    expect(opaque?.srcSet).toBeTruthy()
  })
})

describe('fixed density descriptors', () => {
  it('emits explicit 1x/2x/3x density candidates for a square avatar source', () => {
    const descriptor = fixedImageDescriptor(
      media({ height: 1000, width: 1000 }),
      'avatar-lg',
    )
    expect(descriptor?.srcSet).toContain(' 1x')
    expect(descriptor?.srcSet).toContain(' 2x')
    expect(descriptor?.srcSet).toContain(' 3x')
    expect(descriptor?.src).toContain('w=64')
    expect(descriptor?.width).toBe(56)
    expect(descriptor?.height).toBe(56)
    expect(optimizerWidths(descriptor?.srcSet)).toEqual([64, 128, 192])
  })

  it('compensates landscape sources so square crops cover both dimensions', () => {
    const descriptor = fixedImageDescriptor(
      media({ height: 1000, width: 2000 }),
      'avatar-sm',
    )
    expect(optimizerWidths(descriptor?.srcSet)).toEqual([64, 128, 192])
  })

  it('uses the natural-width maximum when no sufficient non-upscaling rung exists', () => {
    const descriptor = fixedImageDescriptor(
      media({ filename: 'small.jpg', height: 192, url: '/api/media/file/small.jpg', width: 230 }),
      'media-object-media',
    )
    expect(descriptor?.srcSet).toContain('w=88')
    expect(descriptor?.srcSet).toContain('w=192')
    expect(descriptor?.srcSet).toContain('/api/media/file/small.jpg 3x')
    expect(descriptor?.srcSet).not.toContain('w=256')
  })

  it('omits density candidates the source cannot truthfully cover', () => {
    const descriptor = fixedImageDescriptor(
      media({ filename: 'tiny.jpg', height: 50, url: '/api/media/file/tiny.jpg', width: 50 }),
      'media-object-media',
    )
    expect(descriptor?.src).toBe('/api/media/file/tiny.jpg')
    expect(descriptor?.srcSet).toBeUndefined()
  })
})

describe('image atom', () => {
  it('renders the complete plain-img descriptor without hydration', () => {
    const descriptor = fluidImageDescriptor(media(), 'body-figure')
    const html = renderToStaticMarkup(<Img alt="Fixture" {...descriptor} />)
    expect(html).toContain('srcSet=')
    expect(html).toContain('sizes=')
    expect(html).toContain('width="2400"')
    expect(html).toContain('height="1200"')
    expect(html).toContain('loading="lazy"')
  })

  it('renders format sources in a picture element when provided', () => {
    const html = renderToStaticMarkup(
      <Img
        alt="Fixture"
        sources={[{ srcSet: '/image.avif', type: 'image/avif' }]}
        src="/image.jpg"
      />,
    )
    expect(html).toContain('<picture>')
    expect(html).toContain('type="image/avif"')
    expect(html).toContain('<img')
  })
})


describe('migrated rendering contexts', () => {
  it('renders figure media through the bound content context', () => {
    const html = renderToStaticMarkup(<Figure media={media()} />)
    expect(html).toContain('srcSet=')
    expect(html).toContain('(min-width: 60rem) 912px, calc(100vw - 48px)')
    expect(html).toContain('loading="lazy"')
  })

  it('renders hero media eager with high priority and viewport sizes', () => {
    const page = { meta: {}, title: 'Hero page' } as never
    const html = renderToStaticMarkup(<PageHero media={media({ height: 1500, width: 3000 })} page={page} />)
    expect(html).toContain('sizes="100vw"')
    expect(html).toContain('loading="eager"')
    expect(html).toContain('fetchPriority="high"')
  })

  it('renders lead-section and onboarding media with their geometry-specific sizes', () => {
    const lead = renderToStaticMarkup(<LeadSection media={media()} title="Lead" />)
    const onboarding = renderToStaticMarkup(<OnboardingStep media={media()} step={1} title="Step" total={2} />)
    expect(lead).toContain('(min-width: 60rem) 912px, calc(100vw - 48px)')
    expect(onboarding).toContain('(min-width: 39rem) 576px, calc(100vw - 48px)')
  })
})


describe('fixed context rendering', () => {
  it('renders avatars with density descriptors from structured media', () => {
    const html = renderToStaticMarkup(
      <Avatar media={media({ height: 1000, width: 1000 })} name="Person X" size="lg" />,
    )
    expect(html).toContain('srcSet=')
    expect(html).toContain(' 1x')
    expect(html).toContain(' 2x')
    expect(html).toContain(' 3x')
    expect(html).toContain('width="56"')
    expect(html).toContain('height="56"')
  })
})


describe('upload image metadata extraction', () => {
  const populate = (buffer: Buffer, mimeType: string) =>
    populateImageMetadata({
      data: { mimeType },
      req: { file: { data: buffer, mimetype: mimeType } },
    } as never)

  it('records static state, alpha presence and intrinsic dimensions', async () => {
    const input = await sharp({
      create: {
        background: { alpha: 0.5, b: 3, g: 2, r: 1 },
        channels: 4,
        height: 10,
        width: 20,
      },
    }).png().toBuffer()
    const result = (await populate(input, 'image/png')) as {
      animationState?: string
      hasAlpha?: boolean
      intrinsicHeight?: number
      intrinsicWidth?: number
    }
    expect(result.animationState).toBe('static')
    expect(result.hasAlpha).toBe(true)
    expect(result.intrinsicWidth).toBe(20)
    expect(result.intrinsicHeight).toBe(10)
  })

  it('normalizes EXIF-rotated intrinsic canvas dimensions', async () => {
    const input = await sharp({
      create: { background: '#ffffff', channels: 3, height: 10, width: 20 },
    }).jpeg().withMetadata({ orientation: 6 }).toBuffer()
    const result = (await populate(input, 'image/jpeg')) as {
      intrinsicHeight?: number
      intrinsicWidth?: number
    }
    expect(result.intrinsicWidth).toBe(10)
    expect(result.intrinsicHeight).toBe(20)
  })

  it('uses unknown animation state for unreadable image bytes', async () => {
    const result = (await populate(Buffer.from('not an image'), 'image/png')) as {
      animationState?: string
    }
    expect(result.animationState).toBe('unknown')
  })
})


describe('media reference extraction', () => {
  it('extracts arr media URLs and slide media placeholders', () => {
    const scan = createMediaReferenceScan()
    extractArrMediaUrlReferences(
      '<img src="/api/media/file/body%20image.png"> ![media:42]() <video poster="/api/media/file/poster.jpg"></video>',
      scan,
      'published',
    )
    expect(scan.filenames.get('body image.png')?.published).toBe(true)
    expect(scan.filenames.get('poster.jpg')?.published).toBe(true)
    expect(scan.mediaIds.get(42)?.published).toBe(true)
  })

  it('extracts nested lexical upload ids', () => {
    const scan = createMediaReferenceScan()
    extractLexicalUploadReferences(
      { root: { children: [{ type: 'upload', value: 17 }] } },
      scan,
      'draft',
    )
    expect(scan.mediaIds.get(17)?.draft).toBe(true)
  })

  it('keeps agent avatar source paths scoped to the structure source repository', () => {
    const scan = createMediaReferenceScan()
    extractAgentAvatarReferences(
      { agents: [{ avatar: 'media/avatar.png', slug: 'person-x' }] },
      scan,
      'published',
      'site-a',
    )
    expect(scan.sourcePaths).toEqual([
      {
        flags: { draft: false, published: true },
        sourcePath: 'media/avatar.png',
        sourceRepo: 'site-a',
      },
    ])
  })
})


describe('non-HTML original image representations', () => {
  it('emits favicon metadata with the original URL and accurate MIME type', () => {
    expect(
      faviconLinkProps(
        media({
          filename: 'favicon.ico',
          mimeType: 'image/x-icon',
          url: '/api/media/file/favicon.ico',
        }),
      ),
    ).toEqual({
      href: '/api/media/file/favicon.ico',
      type: 'image/x-icon',
    })
  })
})
