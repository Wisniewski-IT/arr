import type { Media } from '@/payload-types'

import { imageDerivativeUrl } from './image-derivative'
import { FLUID_WIDTHS, OPTIMIZER_WIDTHS } from './image-widths'

// Payload media is stored full-size (AI avatars are ~400 KB PNGs);
// display URLs go through the built-in image optimizer (/_next/image)
// so cards and bylines don't pull originals. Only local
// /api/media/file/** paths are optimizable (next.config localPatterns) —
// anything else passes through unchanged.

export function absoluteMediaUrl(
  url: string | null | undefined,
  baseUrl: string,
): string | undefined {
  if (!url) {
    return undefined
  }
  if (/^https?:\/\//i.test(url)) {
    return url
  }
  const base = baseUrl.replace(/\/+$/, '')
  return `${base}${url.startsWith('/') ? url : `/${url}`}`
}

export function faviconLinkProps(
  media: Media | null | undefined,
): { href: string; type?: string } | undefined {
  if (!media?.url) {
    return undefined
  }
  return {
    href: media.url,
    ...(media.mimeType ? { type: media.mimeType } : {}),
  }
}

export function optimizeMediaUrl(
  url: string | undefined,
  width: number,
  quality = 75,
): string | undefined {
  // SVGs are vectors — the raster optimizer refuses them (400) anyway.
  if (!url || !url.startsWith('/api/media/file/') || url.endsWith('.svg')) {
    return url
  }
  return `/_next/image?url=${encodeURIComponent(url)}&w=${width}&q=${quality}`
}

export type MediaWithImageMetadata = Media & {
  animationState?: 'animated' | 'static' | 'unknown' | null
  hasAlpha?: boolean | null
}

export type ResponsiveImageDescriptor = {
  fetchPriority?: 'high' | 'low' | 'auto'
  height?: number
  loading?: 'eager' | 'lazy'
  sizes?: string
  sources?: {
    sizes?: string
    srcSet: string
    type: string
  }[]
  src: string
  srcSet?: string
  width?: number
}

export type FluidImageContext =
  | 'page-hero'
  | 'post-cover-figure'
  | 'body-figure'
  | 'job-body-figure'
  | 'onboarding-step-media'
  | 'lead-section-media'
  | 'post-card-media-1'
  | 'post-card-media-2'
  | 'post-card-media-3'
  | 'featured-post-card-media'
  | 'feature-card-media-1'
  | 'feature-card-media-2'
  | 'feature-card-media-3'

export type FixedImageContext =
  | 'avatar-base'
  | 'avatar-sm'
  | 'avatar-lg'
  | 'witspace-picture'
  | 'media-object-media'

const FLUID_SIZES: Record<FluidImageContext, string> = {
  'page-hero': '100vw',
  'post-cover-figure': '(min-width: 60rem) 912px, calc(100vw - 48px)',
  'body-figure': '(min-width: 60rem) 912px, calc(100vw - 48px)',
  'job-body-figure': '(min-width: 60rem) 912px, calc(100vw - 48px)',
  'onboarding-step-media': '(min-width: 39rem) 576px, calc(100vw - 48px)',
  'lead-section-media': '(min-width: 60rem) 912px, calc(100vw - 48px)',
  'post-card-media-1': '(min-width: 60rem) 910px, calc(100vw - 50px)',
  'post-card-media-2': '(min-width: 60rem) 446px, (max-width: 48rem) calc(100vw - 50px), calc(50vw - 34px)',
  'post-card-media-3': '(min-width: 60rem) 291.33px, (max-width: 48rem) calc(100vw - 50px), calc(33.333333vw - 28.666667px)',
  'featured-post-card-media': '(min-width: 60rem) 360.8px, (min-width: 48rem) calc(40vw - 23.2px), calc(100vw - 50px)',
  'feature-card-media-1': '(min-width: 60rem) 910px, calc(100vw - 50px)',
  'feature-card-media-2': '(min-width: 60rem) 446px, (min-width: 36rem) calc(50vw - 34px), calc(100vw - 50px)',
  'feature-card-media-3': '(min-width: 60rem) 291.33px, (min-width: 53rem) calc(33.333333vw - 28.666667px), (min-width: 36rem) calc(50vw - 34px), calc(100vw - 50px)',
}

const FALLBACK_WIDTHS: Record<FluidImageContext, number> = {
  'page-hero': 2560,
  'post-cover-figure': 912,
  'body-figure': 912,
  'job-body-figure': 912,
  'onboarding-step-media': 576,
  'lead-section-media': 912,
  'post-card-media-1': 910,
  'post-card-media-2': 910,
  'post-card-media-3': 910,
  'featured-post-card-media': 910,
  'feature-card-media-1': 910,
  'feature-card-media-2': 910,
  'feature-card-media-3': 910,
}

const MAX_PHYSICAL_WIDTHS: Record<FluidImageContext, number> = {
  'page-hero': 2560,
  'post-cover-figure': 1824,
  'body-figure': 1824,
  'job-body-figure': 1824,
  'onboarding-step-media': 1152,
  'lead-section-media': 1824,
  'post-card-media-1': 1820,
  'post-card-media-2': 1436,
  'post-card-media-3': 1436,
  'featured-post-card-media': 1436,
  'feature-card-media-1': 1820,
  'feature-card-media-2': 1436,
  'feature-card-media-3': 1436,
}

const FIXED_CSS_WIDTHS: Record<FixedImageContext, number> = {
  'avatar-base': 35,
  'avatar-sm': 28,
  'avatar-lg': 56,
  'witspace-picture': 44,
  'media-object-media': 64,
}

const NATURAL_WIDTH_CONTEXTS = new Set<FluidImageContext>([
  'post-cover-figure',
  'body-figure',
  'job-body-figure',
])

const uniqueSorted = (widths: number[]) => [...new Set(widths)].sort((a, b) => a - b)

const isLocalMediaUrl = (url?: null | string): url is string =>
  typeof url === 'string' && url.startsWith('/api/media/file/')

const isVector = (media: MediaWithImageMetadata | null | undefined) =>
  media?.mimeType === 'image/svg+xml' || media?.filename?.endsWith('.svg') === true

const isIco = (media: MediaWithImageMetadata | null | undefined) =>
  media?.mimeType === 'image/x-icon' ||
  media?.mimeType === 'image/vnd.microsoft.icon' ||
  media?.filename?.endsWith('.ico') === true

const animationState = (media: MediaWithImageMetadata) => {
  if (media.animationState) return media.animationState
  if (media.mimeType === 'image/jpeg') return 'static'
  return 'unknown'
}

const unsafeAlphaDownlevel = (media: MediaWithImageMetadata) =>
  (media.mimeType === 'image/webp' || media.mimeType === 'image/avif') && media.hasAlpha !== false

const canUseRuntimeOptimizer = (
  media: MediaWithImageMetadata | null | undefined,
  original: string,
  width?: number,
  height?: number,
) => {
  if (!media) return false
  return !isVector(media) &&
  !isIco(media) &&
  isLocalMediaUrl(original) &&
  Boolean(width && height) &&
  animationState(media) === 'static' &&
  !unsafeAlphaDownlevel(media)
}

const candidateUrl = (
  media: MediaWithImageMetadata,
  mediaUrlValue: string,
  width: number,
  intrinsicWidth: number,
) =>
  width === intrinsicWidth && !OPTIMIZER_WIDTHS.includes(width)
    ? mediaUrlValue
    : imageDerivativeUrl(media.id, width)

const srcsetFor = (
  media: MediaWithImageMetadata,
  mediaUrlValue: string,
  widths: number[],
  intrinsicWidth: number,
) =>
  widths
    .map((width) => `${candidateUrl(media, mediaUrlValue, width, intrinsicWidth)} ${width}w`)
    .join(', ')

const fluidCandidateWidths = (intrinsicWidth: number, maximumPhysicalWidth: number) => {
  const highestUsefulRung = FLUID_WIDTHS.find((width) => width >= maximumPhysicalWidth) ?? 2560
  const upperWidth = Math.min(intrinsicWidth, highestUsefulRung)
  const widths: number[] = FLUID_WIDTHS.filter((width) => width <= upperWidth)
  const targetWidth = Math.min(maximumPhysicalWidth, intrinsicWidth)
  const largestWidth = widths[widths.length - 1] ?? 0
  if (
    intrinsicWidth < 2560 &&
    !FLUID_WIDTHS.some((width) => width === intrinsicWidth) &&
    largestWidth < targetWidth
  ) {
    widths.push(intrinsicWidth)
  }
  return uniqueSorted(widths)
}

const clampedNaturalSizes = (context: FluidImageContext, intrinsicWidth?: null | number) => {
  const base = FLUID_SIZES[context]
  if (!NATURAL_WIDTH_CONTEXTS.has(context) || !intrinsicWidth || intrinsicWidth >= 912) {
    return base
  }
  return `(min-width: ${intrinsicWidth + 48}px) ${intrinsicWidth}px, calc(100vw - 48px)`
}

export function fluidImageDescriptor(
  media: MediaWithImageMetadata | null | undefined,
  context: FluidImageContext,
): ResponsiveImageDescriptor | undefined {
  const original = media?.url ?? undefined
  if (!media || !original) return undefined
  const width = media?.intrinsicWidth ?? media?.width ?? undefined
  const height = media?.intrinsicHeight ?? media?.height ?? undefined
  const priority = context === 'page-hero' || context === 'post-cover-figure'
  const base: ResponsiveImageDescriptor = {
    fetchPriority: priority ? 'high' : 'auto',
    height,
    loading: priority ? 'eager' : 'lazy',
    src: original,
    width,
  }
  if (!canUseRuntimeOptimizer(media, original, width, height)) return base
  const widths = fluidCandidateWidths(width as number, MAX_PHYSICAL_WIDTHS[context])
  if (!widths.length) return base
  const fallbackWidth = FALLBACK_WIDTHS[context]
  const fallback = widths.find((candidate) => candidate >= Math.min(fallbackWidth, width as number)) ?? widths[widths.length - 1]
  return {
    ...base,
    sizes: clampedNaturalSizes(context, width),
    src: candidateUrl(media, original, fallback, width as number),
    srcSet: srcsetFor(media, original, widths, width as number),
  }
}

const fixedDensityWidth = (
  cssWidth: number,
  density: number,
  intrinsicWidth: number,
  intrinsicHeight: number,
) => {
  const aspectCompensation = Math.max(1, intrinsicWidth / intrinsicHeight)
  const requiredWidth = Math.ceil(cssWidth * density * aspectCompensation)
  if (requiredWidth > intrinsicWidth) return undefined
  return OPTIMIZER_WIDTHS.find((width) => width >= requiredWidth && width <= intrinsicWidth) ?? intrinsicWidth
}

export function fixedImageDescriptor(
  media: MediaWithImageMetadata | null | undefined,
  context: FixedImageContext,
): ResponsiveImageDescriptor | undefined {
  const original = media?.url ?? undefined
  if (!media || !original) return undefined
  const cssWidth = FIXED_CSS_WIDTHS[context]
  const base: ResponsiveImageDescriptor = {
    fetchPriority: 'auto',
    height: cssWidth,
    loading: 'lazy',
    src: original,
    width: cssWidth,
  }
  const intrinsicWidth = media?.intrinsicWidth ?? media?.width ?? undefined
  const intrinsicHeight = media?.intrinsicHeight ?? media?.height ?? undefined
  if (!canUseRuntimeOptimizer(media, original, intrinsicWidth, intrinsicHeight)) return base
  const densities = [1, 2, 3]
    .map((density) => ({
      density,
      width: fixedDensityWidth(cssWidth, density, intrinsicWidth as number, intrinsicHeight as number),
    }))
    .filter((candidate): candidate is { density: number; width: number } => typeof candidate.width === 'number')
  if (!densities.length) return base
  const first = densities.find((candidate) => candidate.density === 1)
  if (!first) return base
  return {
    ...base,
    src: candidateUrl(media, original, first.width, intrinsicWidth as number),
    srcSet: densities
      .map((candidate) => `${candidateUrl(media, original, candidate.width as number, intrinsicWidth as number)} ${candidate.density}x`)
      .join(', '),
  }
}

export function postCardContext(columns: 1 | 2 | 3): FluidImageContext {
  return `post-card-media-${columns}` as FluidImageContext
}

export function featureCardContext(itemCount: number): FluidImageContext {
  return itemCount <= 1 ? 'feature-card-media-1' : itemCount === 2 ? 'feature-card-media-2' : 'feature-card-media-3'
}

// Prefer the pre-generated variant (Media.imageSizes) for a display
// context; fall back to the optimizer for docs uploaded before sizes
// existed, then to the raw original for non-media/external URLs.
export function mediaUrl(
  media: Media | null | undefined,
  size: 'avatar' | 'card' | 'content' | 'hero' | 'logo',
  fallbackWidth: number,
): string | undefined {
  return (
    media?.sizes?.[size]?.url ??
    optimizeMediaUrl(media?.url ?? undefined, fallbackWidth)
  )
}
