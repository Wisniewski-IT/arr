import fs from 'fs/promises'
import os from 'os'
import zlib from 'zlib'
import path from 'path'

import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import sharp from 'sharp'
import { imageOptimizerTransform } from 'next/experimental/image-optimizer-transform.js'
import { convertMarkdownToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical'
import { describe, expect, it } from 'vitest'

import { Avatar } from '@/components/atoms/avatar'
import { Img } from '@/components/atoms/image'
import { Figure } from '@/components/molecules/figure'
import { LeadSection } from '@/components/organisms/lead-section'
import { OnboardingStep } from '@/components/organisms/onboarding-step'
import { PageHero } from '@/components/organisms/page-hero'
import { mediaRead } from '@/access/media'
import { protectedMediaFileHandler } from '@/lib/protected-media-file'
import { Media } from '@/collections/Media'
import { Pages } from '@/collections/Pages'
import { Jobs } from '@/plugins/jobs/collections/Jobs'
import { markdownToSections } from '@/plugins/jobs/hooks/markdownSections'
import { populateImageMetadata } from '@/hooks/imageMetadata'
import { enforceMediaInputBoundary } from '@/hooks/mediaInputBoundary'
import { noStoreMediaError } from '@/hooks/noStoreMediaError'
import { findMarkdownImageInputErrors, markdownImageInputErrorMessage } from '@/lib/markdown-image-validation'
import { sanitizeMarkdownRawHtml } from '@/lib/raw-html-sanitize'
import { IMAGE_UPLOAD_REQUEST_LIMIT_BYTES, sniffImageMimeType, validateImageUploadInput } from '@/lib/image-input'
import { readAnimatedDerivative, writeAnimatedDerivatives } from '@/lib/animated-derivatives'
import { validateImageDerivative } from '@/lib/image-derivative-validation'
import { inspectRasterImage } from '@/lib/image-metadata'
import { readLogoDerivative, writeLogoDerivatives } from '@/lib/logo-derivatives'
import {
  counterCropOrientation,
  cropIntrinsicDimensions,
  readStaticDerivative,
  selectStaticDerivativeFormat,
  staticCropFluidWidths,
  staticDerivativeCacheDirectory,
  writeStaticDerivatives,
} from '@/lib/static-derivatives'
import { OPTIMIZER_WIDTHS } from '@/lib/image-widths'
import {
  createMediaReferenceScan,
  extractAgentAvatarReferences,
  extractArrMediaUrlReferences,
  extractLexicalUploadReferences,
  scanMediaReferences,
} from '@/lib/media-visibility'
import {
  faviconLinkProps,
  fixedImageDescriptor,
  fluidImageDescriptor,
  logoImageDescriptor,
  type FluidImageContext,
  type MediaWithImageMetadata,
} from '@/lib/media'
import { collectArrHtmlMediaFilenames } from '@/lib/html-media'
import { applyMarkdownImageLayoutMarkers, normalizeMarkdownHtmlImages } from '@/lib/markdown-html-media'
import { mediaSlideHtml, prioritizeInitialSlideMedia, replaceArrHtmlMedia, replaceSlideMediaMarkdown } from '@/lib/slide-media'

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

  it('emits counter-orientation crop sources for landscape fluid images', () => {
    const descriptor = fluidImageDescriptor(media(), 'body-figure')
    const orientationSource = descriptor?.sources?.find((source) => source.media === '(orientation: portrait)')
    expect(orientationSource).toBeTruthy()
    expect(orientationSource?.srcSet).toContain('crop=portrait')
    expect(orientationSource?.srcSet).toContain('/image?id=1&w=480&crop=portrait 480w')
    expect(orientationSource?.sizes).toBe(descriptor?.sizes)
    for (const candidate of widthCandidates(orientationSource?.srcSet)) {
      expect(Number(candidate.width)).toBeLessThanOrEqual(960)
    }
  })

  it('omits crop sources for square originals and non-fluid fixed contexts', () => {
    const square = fluidImageDescriptor(
      media({ height: 1200, intrinsicHeight: 1200, intrinsicWidth: 2400, width: 2400 }),
      'body-figure',
    )
    expect(square?.sources?.length).toBeTruthy()
    const squareOriginal = fluidImageDescriptor(
      media({ height: 1200, intrinsicHeight: 1200, intrinsicWidth: 1200, width: 1200 }),
      'body-figure',
    )
    expect(squareOriginal?.sources?.find((source) => source.media)).toBeUndefined()
    const fixed = fixedImageDescriptor(media(), 'avatar-base')
    expect(fixed?.sources).toBeUndefined()
  })

  it('renders authored variants first and suppresses overridden automatic crops', () => {
    const variant = media({
      filename: 'portrait.jpg',
      height: 1200,
      id: 8,
      intrinsicHeight: 1200,
      intrinsicWidth: 960,
      url: '/api/media/file/portrait.jpg',
      width: 960,
    })
    const descriptor = fluidImageDescriptor(media(), 'body-figure', {
      variants: [{ condition: '(orientation: portrait)', media: variant }],
    })
    expect(descriptor?.sources?.[0]?.media).toBe('(orientation: portrait)')
    expect(descriptor?.sources?.[0]?.srcSet).toContain('/image?id=8&w=480 480w')
    expect(descriptor?.sources?.some((source) => source.srcSet.includes('crop=portrait'))).toBe(false)
  })

  it('keeps automatic crops when authored variants target width-only conditions', () => {
    const variant = media({
      filename: 'small.jpg',
      id: 9,
      intrinsicHeight: 600,
      intrinsicWidth: 1200,
      url: '/api/media/file/small.jpg',
    })
    const descriptor = fluidImageDescriptor(media(), 'body-figure', {
      variants: [{ condition: '(max-width: 600px)', media: variant }],
    })
    expect(descriptor?.sources?.[0]?.media).toBe('(max-width: 600px)')
    expect(descriptor?.sources?.some((source) => source.srcSet.includes('crop=portrait'))).toBe(true)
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

  it.each<[FluidImageContext, string, number]>([
    ['page-hero', '100vw', 2560],
    ['post-cover-figure', '(min-width: 60rem) 912px, calc(100vw - 48px)', 1920],
    ['body-figure', '(min-width: 60rem) 912px, calc(100vw - 48px)', 1920],
    ['job-body-figure', '(min-width: 60rem) 912px, calc(100vw - 48px)', 1920],
    ['onboarding-step-media', '(min-width: 39rem) 576px, calc(100vw - 48px)', 1280],
    ['lead-section-media', '(min-width: 60rem) 912px, calc(100vw - 48px)', 1920],
    ['slide-deck-media', '50vw', 2560],
    ['showcase-image', '192px', 768],
    ['post-card-media-1', '(min-width: 60rem) 910px, calc(100vw - 50px)', 1920],
    ['post-card-media-2', '(min-width: 60rem) 446px, (max-width: 48rem) calc(100vw - 50px), calc(50vw - 34px)', 1600],
    ['post-card-media-3', '(min-width: 60rem) 291.33px, (max-width: 48rem) calc(100vw - 50px), calc(33.333333vw - 28.666667px)', 1600],
    ['featured-post-card-media', '(min-width: 60rem) 360.8px, (min-width: 48rem) calc(40vw - 23.2px), calc(100vw - 50px)', 1600],
    ['feature-card-media-1', '(min-width: 60rem) 910px, calc(100vw - 50px)', 1920],
    ['feature-card-media-2', '(min-width: 60rem) 446px, (min-width: 36rem) calc(50vw - 34px), calc(100vw - 50px)', 1600],
    ['feature-card-media-3', '(min-width: 60rem) 291.33px, (min-width: 53rem) calc(33.333333vw - 28.666667px), (min-width: 36rem) calc(50vw - 34px), calc(100vw - 50px)', 1600],
  ])('binds the documented sizes and physical coverage for %s', (context, sizes, largestWidth) => {
    const descriptor = fluidImageDescriptor(media({ height: 2000, width: 4000 }), context)
    const candidates = widthCandidates(descriptor?.srcSet)
    expect(descriptor?.sizes).toBe(sizes)
    expect(candidates.at(-1)?.width).toBe(largestWidth)
    expect(candidates.every((candidate) => candidate.width <= 4000)).toBe(true)
    expect(optimizerWidths(descriptor?.srcSet).every((width) => OPTIMIZER_WIDTHS.includes(width))).toBe(true)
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

  it('keeps WebP/AVIF alpha sources responsive because the gateway has an alpha-safe PNG fallback', () => {
    for (const hasAlpha of [true, null]) {
      const descriptor = fluidImageDescriptor(
        media({ hasAlpha, mimeType: 'image/webp' }),
        'body-figure',
      )
      expect(descriptor?.srcSet).toContain('/image?id=1&w=480')
    }
  })
  it('emits explicit 1x/2x/3x density candidates for a square avatar source', () => {
    const descriptor = fixedImageDescriptor(
      media({ height: 1000, width: 1000 }),
      'avatar-lg',
    )
    expect(descriptor?.srcSet).toContain('/image?id=1&w=64 1x')
    expect(descriptor?.srcSet).toContain('/image?id=1&w=128 2x')
    expect(descriptor?.srcSet).toContain('/image?id=1&w=192 3x')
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
  it('clamps fluid descriptors to an explicit raw-html display width', () => {
    const descriptor = fluidImageDescriptor(media(), 'body-figure', { displayWidth: 600 })
    expect(descriptor?.width).toBe(600)
    expect(descriptor?.height).toBe(300)
    expect(descriptor?.sizes).toBe('(min-width: 648px) 600px, calc(100vw - 48px)')
    expect(Math.max(...widthCandidates(descriptor?.srcSet).map((candidate) => candidate.width))).toBeLessThanOrEqual(1280)
  })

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



describe('media upload original contract', () => {
  it('stores authoritative uploaded originals without legacy semantic sizes or lossy upload-time conversion', () => {
    expect(Media.upload).not.toHaveProperty('imageSizes')
    expect(Media.upload).not.toHaveProperty('formatOptions')
    expect(Media.upload).not.toHaveProperty('resizeOptions')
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

  it('keeps intrinsic dimensions when animation state is unknown', async () => {
    const chunk = (type: string, data: Buffer) => {
      const length = Buffer.alloc(4)
      length.writeUInt32BE(data.length)
      const body = Buffer.concat([Buffer.from(type), data])
      const crc = Buffer.alloc(4)
      crc.writeUInt32BE(zlib.crc32(body))
      return Buffer.concat([length, body, crc])
    }
    const ihdr = Buffer.alloc(13)
    ihdr.writeUInt32BE(100, 0)
    ihdr.writeUInt32BE(40, 4)
    ihdr[8] = 8
    ihdr[9] = 6
    const actl = Buffer.alloc(8)
    actl.writeUInt32BE(2, 0)
    actl.writeUInt32BE(0, 4)
    const scanlines = Buffer.alloc((100 * 4 + 1) * 40)
    const input = Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk('IHDR', ihdr),
      chunk('acTL', actl),
      chunk('IDAT', zlib.deflateSync(scanlines)),
      chunk('IEND', Buffer.alloc(0)),
    ])
    const result = (await populate(input, 'image/png')) as {
      animationState?: string
      intrinsicHeight?: number
      intrinsicWidth?: number
    }
    expect(result).toMatchObject({
      animationState: 'unknown',
      intrinsicHeight: 40,
      intrinsicWidth: 100,
    })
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

  it('ignores prose media references outside slide templates', async () => {
    const page = {
      _status: 'published',
      markdownRaw: '![media:17]() ordinary prose mentioning media:19',
      template: 'default',
    }
    const slide = {
      _status: 'published',
      markdownRaw: 'bare slide reference media:18',
      template: 'slide',
    }
    const payload = {
      find: async ({ collection }: { collection: string }) => ({
        docs: collection === 'pages' ? [page, slide] : [],
        hasNextPage: false,
      }),
      findGlobal: async () => ({}),
      logger: { warn: () => undefined },
    }

    const scan = await scanMediaReferences(payload as never)

    expect(scan.mediaIds.get(17)?.published).toBe(true)
    expect(scan.mediaIds.get(18)?.published).toBe(true)
    expect(scan.mediaIds.get(19)).toBeUndefined()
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

  it('extracts authored picture variant ids from lexical upload fields', () => {
    const scan = createMediaReferenceScan()
    extractLexicalUploadReferences(
      {
        root: {
          children: [{
            fields: { variants: [{ condition: '(orientation: portrait)', id: 23 }] },
            type: 'upload',
            value: 17,
          }],
        },
      },
      scan,
      'published',
    )
    expect(scan.mediaIds.get(17)?.published).toBe(true)
    expect(scan.mediaIds.get(23)?.published).toBe(true)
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


describe('image input boundary', () => {
  it('accepts matching supported raster input', async () => {
    const png = await sharp({
      create: { background: '#fff', channels: 3, height: 2, width: 2 },
    }).png().toBuffer()
    expect(sniffImageMimeType(png)).toBe('image/png')
    expect(
      validateImageUploadInput({
        contentLength: IMAGE_UPLOAD_REQUEST_LIMIT_BYTES,
        data: png,
        filename: 'ok.png',
        mimeType: 'image/png',
      }),
    ).toBe('image')
  })

  it('rejects mismatched extension, MIME and byte identity', async () => {
    const png = await sharp({
      create: { background: '#fff', channels: 3, height: 2, width: 2 },
    }).png().toBuffer()
    expect(() =>
      validateImageUploadInput({
        data: png,
        filename: 'wrong.jpg',
        mimeType: 'image/jpeg',
      }),
    ).toThrow(/mislabeled/)
    expect(() =>
      validateImageUploadInput({
        data: png,
        filename: 'wrong.png',
        mimeType: 'image/jpeg',
      }),
    ).toThrow(/mislabeled/)
  })

  it('strips client-supplied derived media state while preserving projection updates', () => {
    const stripped = enforceMediaInputBoundary({
      args: {
        data: {
          alt: 'Client state attempt',
          mediaKind: 'image',
          referenceState: 'published-visible',
          sourcePath: 'media/example.jpg',
          visibility: 'public',
        },
      },
      operation: 'create',
      req: {},
    } as never) as { data: Record<string, unknown> }
    expect(stripped.data).toEqual({
      alt: 'Client state attempt',
      sourcePath: 'media/example.jpg',
    })

    const projected = enforceMediaInputBoundary({
      args: { data: { referenceState: 'published-visible', visibility: 'public' } },
      operation: 'update',
      req: { context: { mediaVisibilityProjection: true } },
    } as never) as { data: Record<string, unknown> }
    expect(projected.data.visibility).toBe('public')
  })

  it('rejects image multipart requests above the exact 8 MiB boundary', async () => {
    const png = await sharp({
      create: { background: '#fff', channels: 3, height: 2, width: 2 },
    }).png().toBuffer()
    expect(() =>
      validateImageUploadInput({
        contentLength: IMAGE_UPLOAD_REQUEST_LIMIT_BYTES + 1,
        data: png,
        filename: 'large.png',
        mimeType: 'image/png',
      }),
    ).toThrow(/8 MiB multipart request-body limit/)
  })


  it('rejects chunked image uploads whose file bytes alone reach the boundary', async () => {
    const png = await sharp({
      create: { background: '#fff', channels: 3, height: 2, width: 2 },
    }).png().toBuffer()
    expect(() =>
      validateImageUploadInput({
        data: Buffer.concat([png, Buffer.alloc(IMAGE_UPLOAD_REQUEST_LIMIT_BYTES)]),
        filename: 'chunked.png',
        mimeType: 'image/png',
      }),
    ).toThrow(/8 MiB multipart request-body limit/)
  })


  it('classifies uploaded images and leaves non-image assets non-image', async () => {
    const png = await sharp({
      create: { background: '#fff', channels: 3, height: 2, width: 2 },
    }).png().toBuffer()
    const imageArgs = { data: {} }
    enforceMediaInputBoundary({
      args: imageArgs,
      operation: 'create',
      req: {
        file: { data: png, mimetype: 'image/png', name: 'ok.png' },
        headers: { 'content-length': '100' },
      },
    } as never)
    expect(imageArgs.data).toMatchObject({ mediaKind: 'image' })

    const assetArgs = { data: {} }
    enforceMediaInputBoundary({
      args: assetArgs,
      operation: 'create',
      req: {
        file: { data: Buffer.from('%PDF-1.4'), mimetype: 'application/pdf', name: 'doc.pdf' },
        headers: { 'content-length': String(IMAGE_UPLOAD_REQUEST_LIMIT_BYTES * 2) },
      },
    } as never)
    expect(assetArgs.data).toMatchObject({ mediaKind: 'non-image' })
  })

  it('leaves non-image media assets outside the image input boundary', () => {
    expect(
      validateImageUploadInput({
        contentLength: IMAGE_UPLOAD_REQUEST_LIMIT_BYTES + 1024,
        data: Buffer.from('%PDF-1.4 fixture'),
        filename: 'document.pdf',
        mimeType: 'application/pdf',
      }),
    ).toBe('non-image')
  })
})


describe('markdown image input validation', () => {
  it('accepts arr media placeholders and arr file URLs', () => {
    expect(
      findMarkdownImageInputErrors(
        '![media:12]() <img src="/api/media/file/a.png">',
      ),
    ).toEqual([])
  })


  it('normalizes raw html image input into upload placeholders through one batched lookup', async () => {
    const calls: unknown[] = []
    const payload = {
      find: async (args: unknown) => {
        calls.push(args)
        return { docs: [{ filename: 'fixture.jpg', id: 7 }] }
      },
    }
    const result = await normalizeMarkdownHtmlImages(
      '<img src="/api/media/file/fixture.jpg">',
      payload as never,
    )
    expect(result).toBe('![media:7]()')
    expect(calls).toHaveLength(1)
  })

  it('rejects picture source elements without a media condition', async () => {
    const payload = { find: async () => ({ docs: [{ filename: 'fixture.jpg', id: 7 }] }) }
    await expect(
      normalizeMarkdownHtmlImages(
        '<picture><source srcset="/api/media/file/fixture.jpg"><img src="/api/media/file/fixture.jpg"></picture>',
        payload as never,
      ),
    ).rejects.toThrow(/media condition/)
  })

  it('rejects unsupported picture source media conditions', async () => {
    const payload = { find: async () => ({ docs: [{ filename: 'fixture.jpg', id: 7 }] }) }
    await expect(
      normalizeMarkdownHtmlImages(
        '<picture><source media="(min-height: 400px)" srcset="/api/media/file/fixture.jpg"><img src="/api/media/file/fixture.jpg"></picture>',
        payload as never,
      ),
    ).rejects.toThrow(/not supported/)
  })

  it('rejects picture source srcset references to non-arr or external media', async () => {
    const payload = { find: async () => ({ docs: [{ filename: 'fixture.jpg', id: 7 }] }) }
    await expect(
      normalizeMarkdownHtmlImages(
        '<picture><source media="(orientation: portrait)" srcset="https://example.com/x.jpg"><img src="/api/media/file/fixture.jpg"></picture>',
        payload as never,
      ),
    ).rejects.toThrow(/not an arr-managed local media reference/)
  })

  it('rejects picture source type attributes and descriptor srcset entries', async () => {
    const payload = { find: async () => ({ docs: [{ filename: 'fixture.jpg', id: 7 }] }) }
    await expect(
      normalizeMarkdownHtmlImages(
        '<picture><source type="image/avif" media="(orientation: portrait)" srcset="/api/media/file/fixture.jpg"><img src="/api/media/file/fixture.jpg"></picture>',
        payload as never,
      ),
    ).rejects.toThrow(/type attributes are not supported/)
    await expect(
      normalizeMarkdownHtmlImages(
        '<picture><source media="(orientation: portrait)" srcset="/api/media/file/fixture.jpg 480w"><img src="/api/media/file/fixture.jpg"></picture>',
        payload as never,
      ),
    ).rejects.toThrow(/exactly one arr-managed image/)
  })

  it('carries validated picture source variants into the upload node fields', async () => {
    const payload = {
      find: async () => ({
        docs: [
          { filename: 'fixture.jpg', id: 7, mediaKind: 'image', mimeType: 'image/jpeg' },
          { filename: 'portrait.jpg', id: 8, mediaKind: 'image', mimeType: 'image/jpeg' },
        ],
      }),
    }
    const normalized = await normalizeMarkdownHtmlImages(
      '<picture><source media="(orientation: portrait)" srcset="/api/media/file/portrait.jpg"><img src="/api/media/file/fixture.jpg"></picture>',
      payload as never,
    )
    const field = Pages.fields.find(
      (candidate) => 'name' in candidate && candidate.name === 'content',
    )
    const content = applyMarkdownImageLayoutMarkers(convertMarkdownToLexical({
      editorConfig: editorConfigFactory.fromField({ field: field as never }),
      markdown: normalized,
    })) as { root: { children: Record<string, unknown>[] } }
    expect(content.root.children).toHaveLength(1)
    expect(content.root.children[0]).toMatchObject({
      fields: { variants: [{ condition: '(orientation: portrait)', id: 8 }] },
      relationTo: 'media',
      type: 'upload',
      value: 7,
    })
    expect(JSON.stringify(content)).not.toContain('arr-image-layout:')
  })



  it('rejects explicit media placeholders that do not resolve to media documents', async () => {
    const payload = { find: async () => ({ docs: [] }) }
    await expect(
      normalizeMarkdownHtmlImages('![media:404]()', payload as never),
    ).rejects.toThrow(/media:404/)
  })

  it('rejects arr html image references that do not resolve to media documents', async () => {
    const payload = { find: async () => ({ docs: [] }) }
    await expect(
      normalizeMarkdownHtmlImages('<img src="/api/media/file/missing.jpg">', payload as never),
    ).rejects.toThrow(/does not resolve/)
  })



  it('rejects explicit media placeholders for non-image and favicon-only ICO media', async () => {
    const payload = {
      find: async () => ({
        docs: [
          { filename: 'asset.pdf', id: 7, mediaKind: 'non-image', mimeType: 'application/pdf' },
        ],
      }),
    }
    await expect(
      normalizeMarkdownHtmlImages('![media:7]()', payload as never),
    ).rejects.toThrow(/supported content image/)

    payload.find = async () => ({
      docs: [
        { filename: 'favicon.ico', id: 7, mediaKind: 'image', mimeType: 'image/x-icon' },
      ],
    })
    await expect(
      normalizeMarkdownHtmlImages('![media:7]()', payload as never),
    ).rejects.toThrow(/ICO is favicon-only/)
  })

  it('converts normalized upload placeholders into media upload nodes', () => {
    const field = Pages.fields.find(
      (candidate) => 'name' in candidate && candidate.name === 'content',
    )
    const content = convertMarkdownToLexical({
      editorConfig: editorConfigFactory.fromField({ field: field as never }),
      markdown: '![media:7]()',
    }) as { root: { children: Record<string, unknown>[] } }
    expect(content.root.children[0]).toMatchObject({
      relationTo: 'media',
      type: 'upload',
      value: 7,
    })
  })

  it('carries raw HTML fallback layout width into the normalized upload node', async () => {
    const payload = {
      find: async () => ({
        docs: [
          {
            filename: 'fixture.jpg',
            id: 7,
            intrinsicHeight: 600,
            intrinsicWidth: 1200,
            mediaKind: 'image',
            mimeType: 'image/jpeg',
          },
          {
            filename: 'portrait.jpg',
            id: 8,
            intrinsicHeight: 1200,
            intrinsicWidth: 960,
            mediaKind: 'image',
            mimeType: 'image/jpeg',
          },
        ],
      }),
    }
    const normalized = await normalizeMarkdownHtmlImages(
      '<picture><source media="(orientation: portrait)" srcset="/api/media/file/portrait.jpg"><img src="/api/media/file/fixture.jpg" width="600"></picture>',
      payload as never,
    )
    const field = Pages.fields.find(
      (candidate) => 'name' in candidate && candidate.name === 'content',
    )
    const content = applyMarkdownImageLayoutMarkers(convertMarkdownToLexical({
      editorConfig: editorConfigFactory.fromField({ field: field as never }),
      markdown: normalized,
    })) as { root: { children: Record<string, unknown>[] } }
    expect(content.root.children).toHaveLength(1)
    expect(content.root.children[0]).toMatchObject({
      fields: { layoutHeight: 300, layoutWidth: 600 },
      relationTo: 'media',
      type: 'upload',
      value: 7,
    })
    expect(JSON.stringify(content)).not.toContain('arr-image-layout:')
  })

  it('rejects external markdown, protocol-relative HTML and data CSS image references with line numbers', () => {
    const errors = findMarkdownImageInputErrors(
      '![remote](https://example.com/a.png)\n<img src="//example.com/b.png">\n<div style="background:url(data:image/png;base64,x)"></div>',
    )
    expect(errors.map((error) => [error.line, error.target])).toEqual([
      [1, 'https://example.com/a.png'],
      [2, '//example.com/b.png'],
      [3, 'data:image/png;base64,x'],
    ])
    expect(markdownImageInputErrorMessage('![x](blob:x)')).toContain('line 1')
  })


  it('carries raw HTML fallback layout width into job rich-text upload nodes', async () => {
    const payload = {
      find: async () => ({
        docs: [
          {
            filename: 'fixture.jpg',
            id: 7,
            intrinsicHeight: 600,
            intrinsicWidth: 1200,
            mediaKind: 'image',
            mimeType: 'image/jpeg',
          },
          {
            filename: 'portrait.jpg',
            id: 8,
            intrinsicHeight: 1200,
            intrinsicWidth: 960,
            mediaKind: 'image',
            mimeType: 'image/jpeg',
          },
        ],
      }),
    }
    const hook = markdownToSections([['descriptionRaw', 'description']])
    const result = await hook({
      collection: Jobs,
      data: {
        descriptionRaw: '<picture><source media="(orientation: portrait)" srcset="/api/media/file/portrait.jpg"><img src="/api/media/file/fixture.jpg" width="600"></picture>',
      },
      operation: 'create',
      req: { payload },
    } as never) as {
      description?: { root?: { children?: Record<string, unknown>[] } }
    }
    expect(result.description?.root?.children?.[0]).toMatchObject({
      fields: { layoutHeight: 300, layoutWidth: 600 },
      type: 'upload',
      value: 7,
    })
  })

  it('rejects external picture source candidates and malformed or unusable picture fallbacks', () => {
    expect(
      findMarkdownImageInputErrors(
        '<picture><source srcset="https://example.com/a.avif 1x, /api/media/file/a.webp 2x"><img src="/api/media/file/a.jpg"></picture>',
      ).map((error) => [error.transport, error.target] as const),
    ).toContainEqual(['HTML srcset', 'https://example.com/a.avif'])
    expect(markdownImageInputErrorMessage('<picture><source srcset="/api/media/file/a.avif"></picture>')).toContain('fallback')
    expect(markdownImageInputErrorMessage('<picture><img src="/api/media/file/a.jpg">')).toContain('missing closing')
    expect(markdownImageInputErrorMessage('<picture><img src="/api/media/file/a.jpg"><source srcset="/api/media/file/a.avif"></picture>')).toContain('exactly one arr-managed fallback')
    expect(markdownImageInputErrorMessage('<picture><picture><img src="/api/media/file/a.jpg"></picture></picture>')).toContain('no nested <picture>')
    expect(markdownImageInputErrorMessage('<picture><img src="/api/media/file/a.jpg"><img src="/api/media/file/b.jpg"></picture>')).toContain('exactly one arr-managed fallback')
    expect(markdownImageInputErrorMessage('<picture>text<img src="/api/media/file/a.jpg"></picture>')).toContain('Unsupported <picture>')
  })

  it('rejects non-arr-managed relative markdown and non-img transport references', () => {
    expect(
      findMarkdownImageInputErrors(
        '![local](images/a.png)\n<video poster="/media/poster.jpg"></video><section data-background-image="media/bg.png"></section>',
      ).map((error) => error.target),
    ).toEqual(['images/a.png', '/media/poster.jpg', 'media/bg.png'])
  })
})


describe('site logo descriptors', () => {
  it('uses aspect-derived fixed dimensions and density candidates for raster logos', () => {
    const descriptor = logoImageDescriptor(media({
      height: 200,
      intrinsicHeight: 200,
      intrinsicWidth: 400,
      width: 400,
    }))
    expect(descriptor?.height).toBe(40)
    expect(descriptor?.width).toBe(80)
    expect(descriptor?.loading).toBe('eager')
    expect(descriptor?.srcSet).toContain('/image?id=1&w=80 1x')
    expect(descriptor?.srcSet).toContain('/image?id=1&w=160 2x')
    expect(descriptor?.srcSet).toContain('/image?id=1&w=240 3x')
  })

  it('uses vector originals without raster candidates', () => {
    const descriptor = logoImageDescriptor(media({
      filename: 'logo.svg',
      mimeType: 'image/svg+xml',
      url: '/api/media/file/logo.svg',
    }))
    expect(descriptor?.src).toBe('/api/media/file/logo.svg')
    expect(descriptor?.srcSet).toBeUndefined()
  })
})


describe('raw HTML sanitization', () => {
  it('removes executable markup and attributes without altering markdown code examples', () => {
    const input = [
      '<img src="/api/media/file/fixture.jpg" onclick="alert(1)"><script>alert(1)</script><a href="javascript:alert(1)">x</a>',
      '```html',
      '<script>alert(1)</script>',
      '```',
    ].join('\n')
    const result = sanitizeMarkdownRawHtml(input)
    expect(result).toContain('<img src="/api/media/file/fixture.jpg">')
    expect(result).not.toContain('onclick')
    expect(result).not.toContain('<script>alert(1)</script><a')
    expect(result).toContain('<a>x</a>')
    expect(result).toContain([
      '```html',
      '<script>alert(1)</script>',
      '```',
    ].join('\n'))
  })

  it('strips entity-encoded dangerous url schemes the browser would decode', () => {
    const cases = [
      '<a href="java&#115;cript:alert(1)">x</a>',
      '<a href="&#106;avascript:alert(1)">x</a>',
      '<a href="javascript&colon;alert(1)">x</a>',
      '<a href="java&Tab;script:alert(1)">x</a>',
      '<a href="&#x6a;avascript:alert(1)">x</a>',
      '<a href="data&#58;text/html,<script>alert(1)</script>">x</a>',
      '<a href="vb&#115;cript:alert(1)">x</a>',
    ]
    for (const input of cases) {
      const result = sanitizeMarkdownRawHtml(input)
      expect(result).toBe('<a>x</a>')
    }
  })

  it('keeps legitimate urls containing entity-encoded characters', () => {
    const input = '<a href="https://ok.test/?a=1&#38;b=2">ok</a>'
    expect(sanitizeMarkdownRawHtml(input)).toBe(input)
  })


  it('removes event attributes after quoted greater-than characters', () => {
    const result = sanitizeMarkdownRawHtml(
      '<img src="/x.png" alt=">" onerror="alert(1)"><a title=">" onclick="alert(1)">x</a>',
    )

    expect(result).not.toContain('onerror')
    expect(result).not.toContain('onclick')
    expect(result).toContain('alt=')
    expect(result).toContain('title=')
  })

  it('removes unsafe schemes from reveal background iframe references', () => {
    expect(sanitizeMarkdownRawHtml('<section data-background-iframe="https://embed.example.test">x</section>')).toBe(
      '<section>x</section>',
    )
  })

  it('drops duplicate attributes instead of letting a later unsafe duplicate survive reparsing', () => {
    expect(sanitizeMarkdownRawHtml('<a href="https://safe.test" href="javascript:alert(1)">x</a>')).toBe(
      '<a href="https://safe.test">x</a>',
    )
  })

  it('removes style elements and unclosed dangerous element content', () => {
    expect(sanitizeMarkdownRawHtml('<style>body{display:none}</style><p>x</p>')).toBe('<p>x</p>')
    expect(sanitizeMarkdownRawHtml('<script><img src=x onerror=alert(1)>')).toBe('')
    expect(sanitizeMarkdownRawHtml('<frameset><frame src="https://evil.test"></frameset>')).toBe('')
  })

  it('does not treat inline backticks as a markdown fence', () => {
    const input = 'text ```html\n<script>alert(1)</script>'
    const result = sanitizeMarkdownRawHtml(input)
    expect(result).toContain('text ```html')
    expect(result).not.toContain('<script')
  })

  it('preserves exact multiline inline code and container fences', () => {
    const inline = '`line one\n<span>markup</span>\nline two`'
    const fenced = '> ```html\n> <script>alert(1)</script>\n> ```'
    expect(sanitizeMarkdownRawHtml(inline)).toBe(inline)
    expect(sanitizeMarkdownRawHtml(fenced)).toBe(fenced)
  })

  it('sanitizes reveal comment attribute directives without dropping benign attributes', () => {
    const input = '<!-- .slide: data-background-iframe="https://embed.test" class="hero" -->\n<!-- .element: onclick="alert(1)" data-preview-link="javascript:alert(1)" href="javascript:alert(1)" data-ok="yes" -->'
    const result = sanitizeMarkdownRawHtml(input)
    expect(result).toContain('class="hero"')
    expect(result).toContain('data-ok="yes"')
    expect(result).not.toContain('data-background-iframe')
    expect(result).not.toContain('data-preview-link')
    expect(result).not.toContain('onclick')
    expect(result).not.toContain('javascript:')
  })

  it('strips reveal preview-link attributes from raw html elements', () => {
    expect(sanitizeMarkdownRawHtml('<div data-preview-link="javascript:alert(1)">x</div>')).toBe('<div>x</div>')
  })

  it('strips payloads hidden by markdown parser differentials and reparsing', () => {
    const cases = [
      '<script>x</script>```html\n\n\n\n```\n<script>alert(1)</script>\n```\nx ',
      '``````- `x x ~~~``<img src=x onerror=alert(1)>``',
      'x ```html\n```<script>alert(1)</script>',
    ]
    for (const input of cases) {
      const result = sanitizeMarkdownRawHtml(input)
      expect(result).not.toContain('<script')
      expect(result).not.toContain('onerror')
    }
  })

  it('neutralizes unsafe markdown link destinations that reveal passes through', () => {
    expect(sanitizeMarkdownRawHtml('[x](https://safe.test)')).toBe('[x](https://safe.test)')
    expect(sanitizeMarkdownRawHtml('[x](javascript:alert(1))')).toBe(
      '&#91;x&#93;&#40;javascript:alert&#40;1&#41;&#41;',
    )
    expect(sanitizeMarkdownRawHtml('<javascript:alert(1)>')).toBe(
      '&lt;javascript:alert&#40;1&#41;&gt;',
    )
  })

  it('neutralizes executable reveal code-fence info strings', () => {
    const result = sanitizeMarkdownRawHtml('```html" onclick="alert(1)\ncode\n```')
    expect(result).toBe('&#96;&#96;&#96;html" onclick="alert&#40;1&#41;\ncode\n&#96;&#96;&#96;')
  })

  it('leaves no executable nodes or attributes after browser parsing', () => {
    const result = sanitizeMarkdownRawHtml(
      '<img src="/x.png" alt=">" onerror="alert(1)"><a href="javascript:alert(1)" onclick="alert(1)">x</a><script>alert(1)</script>',
    )
    const template = document.createElement('template')
    template.innerHTML = result
    expect(template.content.querySelector('script')).toBeNull()
    expect(template.content.querySelector('[onerror]')).toBeNull()
    expect(template.content.querySelector('[onclick]')).toBeNull()
    expect(template.content.querySelector('a')?.getAttribute('href')).toBeNull()
  })
})

describe('slide media resolution', () => {
  it('serializes slide media as controlled responsive plain-img HTML', () => {
    const html = mediaSlideHtml(media({ height: 900, intrinsicHeight: 900, intrinsicWidth: 1800, width: 1800 }))
    expect(html).toContain('srcset=')
    expect(html).toContain('sizes="(min-width: 60rem) 855px, calc((100vw - 48px) * 0.9375)"')
    expect(html).toContain('width="1800"')
    expect(html).toContain('height="900"')
    expect(html).toContain('alt="Fixture image"')
    expect(html).not.toContain('<script')
  })


  it('normalizes arr-managed raw img and retains validated picture variants in slide markup', () => {
    const input = '<img src="/api/media/file/fixture.jpg">\n<picture><source media="(orientation: portrait)" srcset="/api/media/file/portrait.jpg"><img src="/api/media/file/fixture.jpg" height="40"></picture>'
    const docs = [
      media({ id: 2 }) as never,
      media({
        filename: 'portrait.jpg',
        height: 1200,
        id: 3,
        url: '/api/media/file/portrait.jpg',
        width: 960,
      }) as never,
    ]
    expect(collectArrHtmlMediaFilenames(input)).toEqual(['fixture.jpg', 'portrait.jpg'])
    const result = replaceArrHtmlMedia(input, docs)
    expect(result.match(/<img /g)).toHaveLength(2)
    expect(result).toContain('<picture>')
    expect(result).toContain('media="(orientation: portrait)"')
    expect(result).toContain('/image?id=3')
    expect(result).toContain('(min-width: 60rem) 1140px')
    expect(result).toContain('width="80"')
    expect(result).toContain('height="40"')
    expect(result).toContain('(min-width: 60rem) 38px')
  })


  it('progressively prioritizes only the first image in the initial horizontal slide', () => {
    const first = '<img src="/image?id=1&amp;w=480" alt="a" loading="lazy" fetchpriority="auto">'
    const second = '<img src="/image?id=2&amp;w=480" alt="b" loading="lazy" fetchpriority="auto">'
    const result = prioritizeInitialSlideMedia(`intro
${first}
---
${second}`)
    expect(result).toContain('loading="eager"')
    expect(result).toContain('fetchpriority="high"')
    expect(result).toContain(`---
${second}`)
  })

  it('replaces unique media placeholders in one pass without inventing missing media', () => {
    const result = replaceSlideMediaMarkdown(
      '![media:1]() ![media:99]()',
      [media({ id: 1 }) as never],
    )
    expect(result).toContain('<img ')
    expect(result).toContain('![media:99]()')
    expect(result.match(/<img /g)).toHaveLength(1)
  })
})


describe('real image fixture semantics', () => {
  const fixture = (name: string) => fs.readFile(path.join('tests/fixtures/images', name))

  it('preserves static aspect and EXIF-oriented intrinsic dimensions', async () => {
    const landscape = await inspectRasterImage(await fixture('landscape.jpg'))
    expect(landscape).toMatchObject({
      animationState: 'static',
      intrinsicHeight: 60,
      intrinsicWidth: 120,
    })
    const rotated = await inspectRasterImage(await fixture('exif-orientation-6.jpg'))
    expect(rotated).toMatchObject({
      intrinsicHeight: 80,
      intrinsicWidth: 40,
    })
  })

  it('detects meaningful alpha in a real PNG fixture', async () => {
    const input = await fixture('alpha.png')
    const metadata = await inspectRasterImage(input)
    expect(metadata).toMatchObject({
      animationState: 'static',
      hasAlpha: true,
    })
    const derivative = await sharp(input).resize({ width: 40 }).png().toBuffer()
    await expect(validateImageDerivative({
      alphaSource: true,
      buffer: derivative,
      contentType: 'image/png',
      expectedType: 'image/png',
      intrinsicHeight: 40,
      intrinsicWidth: 80,
      width: 40,
    })).resolves.toBe(true)
  })

  it('detects animated GIF/WebP fixtures and preserves GIF frame timing in derivatives', async () => {
    await expect(inspectRasterImage(await fixture('animated.gif'))).resolves.toMatchObject({
      animationState: 'animated',
      intrinsicHeight: 40,
      intrinsicWidth: 100,
    })
    await expect(inspectRasterImage(await fixture('animated.webp'))).resolves.toMatchObject({
      animationState: 'animated',
      intrinsicHeight: 40,
      intrinsicWidth: 100,
    })

    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'arr-gif-fixture-'))
    try {
      await fs.copyFile(path.join('tests/fixtures/images', 'animated.gif'), path.join(root, 'animated.gif'))
      const animatedMedia = media({
        animationState: 'animated',
        filename: 'animated.gif',
        height: 40,
        id: 993,
        intrinsicHeight: 40,
        intrinsicWidth: 100,
        mimeType: 'image/gif',
        width: 100,
      })
      await writeAnimatedDerivatives(animatedMedia as never, root)
      const derivative = await readAnimatedDerivative(animatedMedia as never, 64, root)
      const derivativeMetadata = await sharp(derivative!, { animated: true }).metadata()
      expect(derivativeMetadata.pages).toBe(2)
      expect(derivativeMetadata.delay).toEqual([100, 200])
    } finally {
      await fs.rm(root, { force: true, recursive: true })
    }
  })

  it('uses documented original-only fallback for animated PNG/AVIF sequences sharp cannot preserve', async () => {
    for (const [filename, mimeType] of [
      ['animated.png', 'image/png'],
      ['animated.avif', 'image/avif'],
    ] as const) {
      const metadata = await inspectRasterImage(await fixture(filename))
      expect(metadata.animationState).toBe('unknown')
      const descriptor = fluidImageDescriptor(media({
        animationState: metadata.animationState === 'unknown' ? 'unknown' : 'static',
        filename,
        mimeType,
        url: `/api/media/file/${filename}`,
      }), 'body-figure')
      expect(descriptor?.src).toBe(`/api/media/file/${filename}`)
      expect(descriptor?.srcSet).toBeUndefined()
    }
  })

  it('keeps SVG vector originals external to raster markup and ICO favicon metadata accurate', async () => {
    const svg = await fixture('vector.svg')
    expect(sniffImageMimeType(svg)).toBe('image/svg+xml')
    const descriptor = fluidImageDescriptor(media({
      filename: 'vector.svg',
      mimeType: 'image/svg+xml',
      url: '/api/media/file/vector.svg',
    }), 'body-figure')
    expect(descriptor?.src).toBe('/api/media/file/vector.svg')
    expect(descriptor?.srcSet).toBeUndefined()

    const ico = await fixture('favicon.ico')
    expect(sniffImageMimeType(ico)).toBe('image/x-icon')
    expect(faviconLinkProps(media({
      filename: 'favicon.ico',
      mimeType: 'image/x-icon',
      url: '/api/media/file/favicon.ico',
    }) as never)).toEqual({
      href: '/api/media/file/favicon.ico',
      type: 'image/x-icon',
    })
  })

  it('handles corrupt image bytes as unknown input rather than inventing metadata', async () => {
    const corrupt = await fixture('corrupt.png')
    expect(sniffImageMimeType(corrupt)).toBeUndefined()
    await expect(inspectRasterImage(corrupt)).resolves.toEqual({ animationState: 'unknown' })
    expect(() => validateImageUploadInput({
      data: corrupt,
      filename: 'corrupt.png',
      mimeType: 'image/png',
    })).toThrow(/corrupt|supported/)
  })

  it('rejects fallback original bytes masquerading as a smaller truthful derivative', async () => {
    const input = await fixture('landscape.jpg')
    const originalFallback = await sharp(input).jpeg().toBuffer()
    await expect(validateImageDerivative({
      alphaSource: false,
      buffer: originalFallback,
      contentType: 'image/jpeg',
      expectedType: 'image/jpeg',
      intrinsicHeight: 60,
      intrinsicWidth: 120,
      width: 64,
    })).resolves.toBe(false)
    const truthful = await sharp(input).resize({ width: 64 }).jpeg().toBuffer()
    await expect(validateImageDerivative({
      alphaSource: false,
      buffer: truthful,
      contentType: 'image/jpeg',
      expectedType: 'image/jpeg',
      intrinsicHeight: 60,
      intrinsicWidth: 120,
      width: 64,
    })).resolves.toBe(true)
  })
})

describe('media static-file access', () => {
  it('allows published-visible or non-image media to anonymous file reads only', () => {
    const constraint = mediaRead({
      isReadingStaticFile: true,
      req: { user: null },
    } as never)
    expect(constraint).toEqual({
      or: [
        { visibility: { equals: 'public' } },
        { mediaKind: { equals: 'non-image' } },
      ],
    })
  })

  it('limits protected preview file reads to editors rather than every API user', () => {
    expect(mediaRead({ isReadingStaticFile: true, req: { user: { role: 'editor' } } } as never)).toBe(true)
    expect(mediaRead({ isReadingStaticFile: true, req: { user: { role: 'content-bot' } } } as never)).not.toBe(true)
    expect(mediaRead({ isReadingStaticFile: false, req: { user: null } } as never)).toBe(true)
  })
})
  it('serves protected images when access passes no doc (editor boolean-true path)', async () => {
    const filename = `visibility-${Date.now()}-handler-test.png`
    await fs.writeFile(path.resolve('media', filename), zlib.gzipSync(Buffer.from('png-bytes')))
    const mediaDoc = { filename, mediaKind: 'image', mimeType: 'image/png', visibility: 'protected' }
    const req = {
      headers: new Headers(),
      payload: { find: async () => ({ docs: [mediaDoc] }) },
    }
    try {
      const response = (await protectedMediaFileHandler(req as never, {
        doc: undefined as never,
        params: { collection: 'media', filename },
      })) as Response
      expect(response.status).toBe(200)
      expect(response.headers.get('cache-control')).toBe('no-store')
    } finally {
      await fs.unlink(path.resolve('media', filename)).catch(() => undefined)
    }
  })

  it('falls through to default serving when the doc lookup finds nothing', async () => {
    const req = {
      headers: new Headers(),
      payload: { find: async () => ({ docs: [] }) },
    }
    const response = await protectedMediaFileHandler(req as never, {
      doc: undefined as never,
      params: { collection: 'media', filename: 'missing.png' },
    })
    expect(response).toBeUndefined()
  })





describe('optimizer transformation proof', () => {
  it('downlevels opaque WebP to JPEG when no modern format is negotiated', async () => {
    const input = await sharp({
      create: { background: '#336699', channels: 3, height: 40, width: 100 },
    }).webp().toBuffer()
    const result = await imageOptimizerTransform(
      { buffer: input, cacheControl: 'public, max-age=3600', contentType: 'image/webp', etag: 'fixture' },
      { href: '/fixture.webp', mimeType: '', quality: 75, width: 64 },
    )
    expect(result.optimized).toBe(true)
    expect(result.contentType).toBe('image/jpeg')
    const metadata = await sharp(result.buffer).metadata()
    expect(metadata.format).toBe('jpeg')
    expect(metadata.width).toBe(64)
    await expect(validateImageDerivative({
      alphaSource: false,
      buffer: result.buffer,
      contentType: result.contentType,
      expectedType: 'image/jpeg',
      intrinsicHeight: 40,
      intrinsicWidth: 100,
      width: 64,
    })).resolves.toBe(true)
  })

  it('exposes optimizer failure fallback bytes so validation can reject untruthful derivatives', async () => {
    const corruptPng = Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      Buffer.from('truncated-after-signature'),
    ])
    const result = await imageOptimizerTransform(
      { buffer: corruptPng, cacheControl: 'public, max-age=3600', contentType: 'image/png', etag: 'corrupt' },
      { href: '/corrupt.png', mimeType: '', quality: 75, width: 64 },
    )
    expect(result.optimized).toBe(false)
    expect(result.buffer.equals(corruptPng)).toBe(true)
    await expect(validateImageDerivative({
      alphaSource: false,
      buffer: result.buffer,
      contentType: result.contentType,
      expectedType: 'image/png',
      intrinsicHeight: 40,
      intrinsicWidth: 100,
      width: 64,
    })).resolves.toBe(false)
  })
})

describe('media response cache contract', () => {
  it('sets public revalidation caching on successful static-file responses', () => {
    const modify = typeof Media.upload === 'object' ? Media.upload.modifyResponseHeaders : undefined
    expect(modify).toBeTypeOf('function')
    const headers = modify?.({ headers: new Headers() } as never) as Headers
    expect(headers.get('Cache-Control')).toBe('public, max-age=3600, must-revalidate')
  })

  it('marks media API errors no-store', () => {
    const req = {} as { responseHeaders?: Headers }
    noStoreMediaError({ req } as never)
    expect(req.responseHeaders?.get('Cache-Control')).toBe('no-store')
  })
})

describe('static fluid derivative pre-generation', () => {
  it('pre-generates truthful AVIF, WebP and fallback fluid width-ladder derivatives', async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'arr-static-media-'))
    try {
      const input = await sharp({
        create: { background: '#336699', channels: 3, height: 600, width: 1200 },
      }).jpeg({ quality: 90 }).toBuffer()
      await fs.writeFile(path.join(root, 'fixture.jpg'), input)
      const staticMedia = media({
        filename: 'fixture.jpg',
        hasAlpha: false,
        height: 600,
        id: 990,
        intrinsicHeight: 600,
        intrinsicWidth: 1200,
        mimeType: 'image/jpeg',
        sourceHash: 'static-fixture-v1',
        width: 1200,
      })
      expect(selectStaticDerivativeFormat(staticMedia as never, 'image/avif,image/webp')).toBe('avif')
      expect(selectStaticDerivativeFormat(staticMedia as never, 'image/webp')).toBe('webp')
      expect(selectStaticDerivativeFormat(staticMedia as never, 'image/jpeg')).toBe('fallback')

      const written = await writeStaticDerivatives(staticMedia as never, root)
      expect(written).toEqual([480, 768, 960])
      for (const [format, type] of [['avif', 'image/avif'], ['webp', 'image/webp'], ['fallback', 'image/jpeg']] as const) {
        const derivative = await readStaticDerivative(staticMedia as never, 960, format, root)
        expect(derivative?.contentType).toBe(type)
        const metadata = await sharp(derivative!.buffer).metadata()
        expect(metadata.width).toBe(960)
        expect(metadata.height).toBe(480)
      }
    } finally {
      await fs.rm(root, { force: true, recursive: true })
    }
  })

  it('keys pre-generated derivatives by replacement fingerprint and prunes superseded versions', async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'arr-static-versioned-media-'))
    try {
      const input = await sharp({
        create: { background: '#336699', channels: 3, height: 600, width: 1200 },
      }).jpeg({ quality: 90 }).toBuffer()
      await fs.writeFile(path.join(root, 'fixture.jpg'), input)
      const base = {
        animationState: 'static' as const,
        filename: 'fixture.jpg',
        hasAlpha: false,
        height: 600,
        id: 989,
        intrinsicHeight: 600,
        intrinsicWidth: 1200,
        mimeType: 'image/jpeg',
        width: 1200,
      }
      await writeStaticDerivatives({ ...base, sourceHash: 'version-one' } as never, root)
      await writeStaticDerivatives({ ...base, sourceHash: 'version-two' } as never, root)
      const cacheRoot = path.dirname(staticDerivativeCacheDirectory(989, 'version-two', root))
      const versions = await fs.readdir(cacheRoot)
      expect(versions).toEqual(['version-two'])
    } finally {
      await fs.rm(root, { force: true, recursive: true })
    }
  })

  it('generates attention-cropped counter-orientation derivatives for landscape originals', async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'arr-static-crop-media-'))
    try {
      const input = await sharp({
        create: { background: '#336699', channels: 3, height: 600, width: 1200 },
      }).jpeg({ quality: 90 }).toBuffer()
      await fs.writeFile(path.join(root, 'fixture.jpg'), input)
      const landscape = {
        animationState: 'static' as const,
        filename: 'fixture.jpg',
        hasAlpha: false,
        height: 600,
        id: 988,
        intrinsicHeight: 600,
        intrinsicWidth: 1200,
        mimeType: 'image/jpeg',
        width: 1200,
      }
      expect(counterCropOrientation(landscape as never)).toBe('portrait')
      expect(cropIntrinsicDimensions(landscape as never, 'portrait')).toEqual({ height: 600, width: 480 })
      expect(staticCropFluidWidths(landscape as never, 'portrait')).toEqual([480])
      await writeStaticDerivatives(landscape as never, root)
      const derivative = await readStaticDerivative(landscape as never, 480, 'avif', root, 'portrait')
      expect(derivative).toBeTruthy()
      const metadata = await sharp(derivative!.buffer).metadata()
      expect(metadata.width).toBe(480)
      expect(metadata.height).toBe(600)
    } finally {
      await fs.rm(root, { force: true, recursive: true })
    }
  })

  it('generates landscape crops for portrait originals and exempts square originals', async () => {
    expect(cropIntrinsicDimensions(
      { intrinsicHeight: 1200, intrinsicWidth: 900 } as never,
      'landscape',
    )).toEqual({ height: 600, width: 900 })
    expect(counterCropOrientation({ intrinsicHeight: 1200, intrinsicWidth: 900 } as never)).toBe('landscape')
    expect(counterCropOrientation({ intrinsicHeight: 1000, intrinsicWidth: 1000 } as never)).toBeUndefined()
    expect(counterCropOrientation({ intrinsicHeight: 1020, intrinsicWidth: 1000 } as never)).toBeUndefined()
  })
})

describe('animated derivative generation', () => {
  it('preserves frame count and timing while resizing animated WebP sources', async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'arr-animated-media-'))
    try {
      const frames = [0, 1].map((_, index) => ({
        create: {
          background: index
            ? { alpha: 1, b: 255, g: 0, r: 0 }
            : { alpha: 1, b: 0, g: 0, r: 255 },
          channels: 4 as const,
          height: 40,
          width: 100,
        },
      }))
      const input = await sharp(frames as never, { join: { animated: true } })
        .webp({ delay: [100, 200] })
        .toBuffer()
      await fs.writeFile(path.join(root, 'animated.webp'), input)
      const animatedMedia = media({
        animationState: 'animated',
        filename: 'animated.webp',
        height: 40,
        id: 991,
        intrinsicHeight: 40,
        intrinsicWidth: 100,
        mimeType: 'image/webp',
        width: 100,
      })
      await writeAnimatedDerivatives(animatedMedia as never, root)
      const derivative = await readAnimatedDerivative(animatedMedia as never, 64, root)
      expect(derivative).toBeTruthy()
      const metadata = await sharp(derivative!, { animated: true }).metadata()
      expect(metadata.pages).toBe(2)
      expect(metadata.delay).toEqual([100, 200])
      expect(metadata.width).toBe(64)
      expect(metadata.pageHeight).toBe(26)
    } finally {
      await fs.rm(root, { force: true, recursive: true })
    }
  })
})


describe('logo derivative generation', () => {
  it('pre-generates exact aspect-dependent density widths', async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'arr-logo-media-'))
    try {
      const input = await sharp({
        create: { background: '#336699', channels: 3, height: 200, width: 400 },
      }).png().toBuffer()
      await fs.writeFile(path.join(root, 'logo.png'), input)
      const logo = media({
        filename: 'logo.png',
        height: 200,
        id: 992,
        intrinsicHeight: 200,
        intrinsicWidth: 400,
        mimeType: 'image/png',
        width: 400,
      })
      await writeLogoDerivatives(logo as never, root)
      const derivative = await readLogoDerivative(logo as never, 240, root)
      expect(derivative).toBeTruthy()
      const metadata = await sharp(derivative!).metadata()
      expect(metadata.width).toBe(240)
      expect(metadata.height).toBe(120)
      expect(metadata.format).toBe('webp')
    } finally {
      await fs.rm(root, { force: true, recursive: true })
    }
  })
})
