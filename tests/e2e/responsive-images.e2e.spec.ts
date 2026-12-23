import fs from 'fs/promises'
import path from 'path'

import { test, expect, type Browser, type Page } from '@playwright/test'
import { getPayload } from 'payload'
import sharp from 'sharp'

import config from '../../src/payload.config.js'
import type { Media } from '../../src/payload-types'

const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
const baseURL = 'http://localhost:3000'
const sourceRepo = 'arr-responsive-e2e'

type PayloadInstance = Awaited<ReturnType<typeof getPayload>>

type Seed = {
  animated: Media
  avatar: Media
  favicon: Media
  jobPath: string
  logo: Media
  pagePath: string
  portrait: Media
  postPath: string
  slidePath: string
  vector: Media
  wide: Media
}

const upload = async (
  payload: PayloadInstance,
  fixture: string,
  mimeType: string,
  alt: string,
  inputData?: Buffer,
) => {
  const data = inputData ?? await fs.readFile(path.join('tests/fixtures/images', fixture))
  const name = `${suffix}-${fixture}`
  return await payload.create({
    collection: 'media',
    data: {
      alt,
      sourceHash: `e2e-${suffix}-${fixture}`,
      sourcePath: `media/${name}`,
      sourceRepo,
    },
    file: { data, mimetype: mimeType, name, size: data.length },
    overrideAccess: true,
  }) as Media
}

const deleteWhere = async (
  payload: PayloadInstance,
  collection: 'jobs' | 'media' | 'pages' | 'posts' | 'structures',
  where: Record<string, unknown>,
) => {
  await payload.delete({ collection, overrideAccess: true, where: where as never }).catch(() => undefined)
}

async function seedResponsiveContent(payload: PayloadInstance): Promise<Seed> {
  const wide = await upload(payload, 'wide.jpg', 'image/jpeg', 'Wide responsive fixture')
  const portraitInput = await sharp(await fs.readFile('tests/fixtures/images/wide.jpg'))
    .resize({ height: 1200, width: 960 })
    .jpeg()
    .toBuffer()
  const portrait = await upload(payload, 'wide.jpg', 'image/jpeg', 'Portrait art-direction fixture', portraitInput)
  const animatedInput = await sharp(await fs.readFile('tests/fixtures/images/animated.webp'), { animated: true })
    .resize({ width: 1200 })
    .webp({ delay: [100, 200] })
    .toBuffer()
  const animated = await upload(payload, 'animated.webp', 'image/webp', 'Animated responsive fixture', animatedInput)
  const vector = await upload(payload, 'vector.svg', 'image/svg+xml', 'Vector responsive fixture')
  const logo = await upload(payload, 'logo-wide.png', 'image/png', 'Responsive logo fixture')
  const favicon = await upload(payload, 'favicon.ico', 'image/x-icon', 'Responsive favicon fixture')
  const avatar = await upload(payload, 'avatar-square.png', 'image/png', 'Responsive avatar fixture')

  const pagePath = `/responsive-images-proof-${suffix}`
  const slidePath = `/responsive-slide-proof-${suffix}`
  const postPath = `/blog/e2e-author/responsive-post-${suffix}`
  const jobPath = `/karriere/responsive-job-${suffix}`
  const wideFile = wide.filename!
  const portraitFile = portrait.filename!

  await payload.create({
    collection: 'pages',
    data: {
      _status: 'published',
      markdownRaw:
        `![media:${wide.id}]()\n\n` +
        `## Body images\n\n` +
        `![media:${wide.id}]()\n\n` +
        `<picture><source media="(orientation: portrait)" srcset="/api/media/file/${portraitFile}"><img src="/api/media/file/${wideFile}" width="600" alt="Raw HTML fixture"></picture>\n\n` +
        `## Animated and vector images\n\n` +
        `![media:${animated.id}]()\n\n` +
        `![media:${vector.id}]()\n`,
      path: pagePath,
      slug: `responsive-images-proof-${suffix}`,
      sourcePath: `responsive-images-proof-${suffix}.md`,
      sourceRepo,
      template: 'landing',
      title: 'Responsive images proof',
    },
    overrideAccess: true,
  })

  await payload.create({
    collection: 'pages',
    data: {
      _status: 'published',
      markdownRaw: `# Slide proof\n\n![media:${wide.id}]()\n\n<div data-background-image="media:${wide.id}">background</div>\n<video poster="media:${wide.id}"></video>\n<div style="background-image:url(media:${wide.id})">css background</div>\n\n---\n\n# Second slide\n`,
      path: slidePath,
      slug: `responsive-slide-proof-${suffix}`,
      slideOptions: { height: 700, width: 960 },
      sourcePath: `responsive-slide-proof-${suffix}.md`,
      sourceRepo,
      template: 'slide',
      title: 'Responsive slide proof',
    },
    overrideAccess: true,
  })

  for (let index = 0; index < 3; index += 1) {
    await payload.create({
      collection: 'posts',
      data: {
        _status: 'published',
        author: 'e2e-author',
        cover: wide.id,
        markdownRaw: `# Responsive post ${index}\n\n![media:${wide.id}]()\n`,
        path: index === 0 ? postPath : `/blog/e2e-author/responsive-post-${suffix}-${index}`,
        publishedAt: `2026-12-${String(10 + index).padStart(2, '0')}`,
        slug: `responsive-post-${suffix}-${index}`,
        sourcePath: `responsive-post-${suffix}-${index}.md`,
        sourceRepo,
        title: `Responsive post ${index}`,
      },
      overrideAccess: true,
    })
  }

  await payload.create({
    collection: 'jobs',
    data: {
      _status: 'published',
      descriptionRaw: `# Job image

![media:${wide.id}]()
`,
      hiringOrganization: {
        logo: logo.id,
        name: 'Responsive Employer',
      },
      path: jobPath,
      slug: `responsive-job-${suffix}`,
      sourcePath: `responsive-job-${suffix}.md`,
      sourceRepo,
      title: 'Responsive job',
    },
    overrideAccess: true,
  })

  await payload.create({
    collection: 'structures',
    data: {
      _status: 'published',
      data: {
        agents: [{
          avatar: `media/${avatar.filename}`,
          name: 'E2E Author',
          slug: 'e2e-author',
        }],
      },
      name: 'agents',
      sourcePath: `agents-${suffix}.yml`,
      sourceRepo,
    },
    overrideAccess: true,
  })

  const cssLight = await fs.readFile('biti/tokens/build/css/arr-light.css', 'utf8')
  const cssDark = await fs.readFile('biti/tokens/build/css/arr-dark.css', 'utf8')
  await payload.updateGlobal({
    slug: 'theme',
    data: {
      cssDark,
      cssLight,
      favicon: favicon.id,
      logo: logo.id,
      meta: { siteName: 'ARR responsive proof' },
    },
    overrideAccess: true,
  })

  return { animated, avatar, favicon, jobPath, logo, pagePath, portrait, postPath, slidePath, vector, wide }
}

async function cleanupResponsiveContent(payload: PayloadInstance) {
  await deleteWhere(payload, 'jobs', { sourceRepo: { equals: sourceRepo } })
  await deleteWhere(payload, 'posts', { sourceRepo: { equals: sourceRepo } })
  await deleteWhere(payload, 'pages', { sourceRepo: { equals: sourceRepo } })
  await deleteWhere(payload, 'structures', { sourceRepo: { equals: sourceRepo } })
  await deleteWhere(payload, 'media', { sourceRepo: { equals: sourceRepo } })
}

const imageMeasurement = async (page: Page, selector: string) => {
  const locator = page.locator(selector).first()
  await expect(locator).toBeVisible()
  await expect.poll(async () =>
    locator.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0),
  ).toBe(true)
  return await locator.evaluate((image: HTMLImageElement) => {
    const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
    const resource = resources.find((entry) => entry.name === image.currentSrc)
    const ancestors = []
    let node = image.parentElement
    while (node && ancestors.length < 8) {
      ancestors.push({
        className: typeof node.className === 'string' ? node.className : '',
        paddingBottom: getComputedStyle(node).paddingBottom,
        paddingLeft: getComputedStyle(node).paddingLeft,
        paddingRight: getComputedStyle(node).paddingRight,
        paddingTop: getComputedStyle(node).paddingTop,
        tag: node.tagName.toLowerCase(),
        width: node.getBoundingClientRect().width,
      })
      node = node.parentElement
    }
    return {
      ancestors,
      complete: image.complete,
      currentSrc: image.currentSrc,
      encodedBodySize: resource?.encodedBodySize ?? 0,
      computedWidth: getComputedStyle(image).width,
      height: image.getBoundingClientRect().height,
      naturalHeight: image.naturalHeight,
      naturalWidth: image.naturalWidth,
      parentWidth: image.parentElement?.getBoundingClientRect().width ?? 0,
      sizes: image.sizes,
      srcSet: image.srcset,
      transferSize: resource?.transferSize ?? 0,
      width: image.getBoundingClientRect().width,
      widthAttribute: image.getAttribute('width'),
    }
  })
}

const candidateWidth = (url: string) => {
  const width = new URL(url).searchParams.get('w')
  return width ? Number(width) : undefined
}

type ReferenceViewport = {
  deviceScaleFactor: number
  height: number
  name: string
  width: number
}

const REFERENCE_VIEWPORTS: ReferenceViewport[] = [
  { deviceScaleFactor: 1, height: 740, name: 'minimum-320x1', width: 320 },
  { deviceScaleFactor: 3, height: 740, name: 'mobile-360x3', width: 360 },
  { deviceScaleFactor: 1, height: 1024, name: 'breakpoint-768x1', width: 768 },
  { deviceScaleFactor: 2, height: 1024, name: 'tablet-768x2', width: 768 },
  { deviceScaleFactor: 1, height: 900, name: 'laptop-1280x1', width: 1280 },
  { deviceScaleFactor: 2, height: 900, name: 'retina-1280x2', width: 1280 },
  { deviceScaleFactor: 1, height: 1080, name: 'desktop-1920x1', width: 1920 },
  { deviceScaleFactor: 1, height: 1440, name: 'wide-2560x1', width: 2560 },
]

const expectCardCandidate = (
  measurement: Awaited<ReturnType<typeof imageMeasurement>>,
  viewport: ReferenceViewport,
) => {
  expect(measurement.complete).toBe(true)
  expect(measurement.srcSet).toContain('/image?')
  expect(measurement.encodedBodySize).toBeLessThan(200 * 1024)
  const width = candidateWidth(measurement.currentSrc)
  if (width) {
    expect(width).toBeGreaterThanOrEqual(Math.floor(measurement.width * viewport.deviceScaleFactor))
  }
}

const measureCardAndFixedGroups = async (browser: Browser, viewport: ReferenceViewport) => {
  const context = await browser.newContext({
    deviceScaleFactor: viewport.deviceScaleFactor,
    viewport: { height: viewport.height, width: viewport.width },
  })
  try {
    const page = await context.newPage()
    await page.goto(`${baseURL}/blog`, { waitUntil: 'networkidle' })

    const featured = await imageMeasurement(page, '.post-list-featured .card-media img')
    expect(featured.sizes).toBe('(min-width: 60rem) 360.8px, (min-width: 48rem) calc(40vw - 23.2px), calc(100vw - 50px)')
    expectCardCandidate(featured, viewport)

    await page.locator('.post-list.card-grid .card-media img').first().scrollIntoViewIfNeeded()
    const gridCard = await imageMeasurement(page, '.post-list.card-grid .card-media img')
    expect(gridCard.sizes).toBe('(min-width: 60rem) 446px, (max-width: 48rem) calc(100vw - 50px), calc(50vw - 34px)')
    expectCardCandidate(gridCard, viewport)

    await page.locator('.avatar img').first().scrollIntoViewIfNeeded()
    const avatar = await imageMeasurement(page, '.avatar img')
    expect(avatar.srcSet).toMatch(/\d+x/)
    expect(avatar.encodedBodySize).toBeLessThan(75 * 1024)

    const logo = await imageMeasurement(page, 'img.site-logo')
    expect(logo.srcSet).toMatch(/\d+x/)
    expect(logo.encodedBodySize).toBeLessThan(75 * 1024)
  } finally {
    await context.close()
  }
}

test.describe.configure({ mode: 'serial' })

test.describe('responsive image browser contract', () => {
  let payload: PayloadInstance
  let seed: Seed
  let themeMedia: { favicon?: null | number; logo?: null | number }

  test.beforeAll(async () => {
    payload = await getPayload({ config })
    const theme = await payload.findGlobal({ slug: 'theme', depth: 0, overrideAccess: true })
    const relationshipId = (value: unknown) => typeof value === 'number'
      ? value
      : value && typeof value === 'object' && 'id' in value && typeof value.id === 'number'
        ? value.id
        : null
    themeMedia = {
      favicon: relationshipId(theme.favicon),
      logo: relationshipId(theme.logo),
    }
    await cleanupResponsiveContent(payload)
    seed = await seedResponsiveContent(payload)
  })

  test.afterAll(async () => {
    await payload.updateGlobal({
      slug: 'theme',
      data: themeMedia,
      overrideAccess: true,
    }).catch(() => undefined)
    await cleanupResponsiveContent(payload)
  })

  for (const viewport of REFERENCE_VIEWPORTS) {
    test(`measures hero and content candidates at ${viewport.name}`, async ({ browser }) => {
      const context = await browser.newContext({
        deviceScaleFactor: viewport.deviceScaleFactor,
        viewport: { height: viewport.height, width: viewport.width },
      })
      const page = await context.newPage()
      const derivativeTypes: string[] = []
      page.on('response', (response) => {
        if (response.url().includes('/image?')) {
          derivativeTypes.push(response.headers()['content-type'] ?? '')
        }
      })
      await page.addInitScript(() => {
        ;(window as unknown as { __imageCls?: number }).__imageCls = 0
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries() as (PerformanceEntry & { hadRecentInput: boolean; sources?: { node?: Element; previousRect: DOMRectReadOnly; currentRect: DOMRectReadOnly }[]; value: number })[]) {
            if (!entry.hadRecentInput) {
              ;(window as unknown as { __imageCls: number }).__imageCls += entry.value
              const target = window as unknown as { __imageClsEntries?: unknown[] }
              target.__imageClsEntries ??= []
              target.__imageClsEntries.push({
                sources: (entry.sources ?? []).map((source) => ({
                  currentRect: source.currentRect,
                  previousRect: source.previousRect,
                  tag: source.node?.tagName,
                  text: source.node?.textContent?.slice(0, 80),
                })),
                value: entry.value,
              })
            }
          }
        }).observe({ type: 'layout-shift', buffered: true })
      })
      await page.goto(`${baseURL}${seed.pagePath}`, { waitUntil: 'networkidle' })

      const hero = await imageMeasurement(page, '.page-hero-media img')
      expect(hero.complete).toBe(true)
      expect(hero.sizes).toBe('100vw')
      expect(hero.width).toBeGreaterThan(viewport.width * 0.95)
      const heroCandidate = candidateWidth(hero.currentSrc)
      if (heroCandidate) {
        expect(heroCandidate).toBeGreaterThanOrEqual(Math.floor(hero.width * viewport.deviceScaleFactor))
        expect(heroCandidate).toBeLessThanOrEqual(2560)
      }
      expect(hero.encodedBodySize).toBeGreaterThan(0)
      expect(hero.encodedBodySize).toBeLessThan(500 * 1024)

      const figures = page.locator('.page-body figure img')
      expect(await figures.count()).toBeGreaterThanOrEqual(4)
      const figure = await imageMeasurement(page, '.page-body figure img')
      expect(figure.naturalWidth).toBeGreaterThan(0)
      expect(figure.complete).toBe(true)
      expect(figure.srcSet).toContain('/image?')
      const expectedContentWidth = viewport.width >= 960
        ? Math.min(912, seed.wide.intrinsicWidth ?? seed.wide.width ?? 912)
        : viewport.width - 48
      expect(Math.abs(figure.width - expectedContentWidth)).toBeLessThanOrEqual(expectedContentWidth * 0.06)
      const figureCandidate = candidateWidth(figure.currentSrc)
      if (figureCandidate) {
        expect(figureCandidate).toBeGreaterThanOrEqual(Math.floor(figure.width * viewport.deviceScaleFactor))
      }
      expect(figure.encodedBodySize).toBeGreaterThan(0)
      expect(figure.encodedBodySize).toBeLessThan(350 * 1024)

      const rawHtmlFigure = await imageMeasurement(page, '.page-body figure:nth-of-type(2) img')
      expect(rawHtmlFigure.widthAttribute).toBe('600')
      expect(rawHtmlFigure.width).toBeLessThanOrEqual(600)
      if (viewport.width >= 960) {
        expect(Math.abs(rawHtmlFigure.width - 600)).toBeLessThanOrEqual(12)
      }

      const animatedFigure = await imageMeasurement(page, '.page-body figure:nth-of-type(3) img')
      expect(animatedFigure.srcSet).toContain('/image?')
      expect(animatedFigure.naturalWidth).toBeGreaterThan(0)
      expect(animatedFigure.encodedBodySize).toBeLessThan(100 * 1024)

      const vectorFigure = await imageMeasurement(page, '.page-body figure:nth-of-type(4) img')
      expect(vectorFigure.srcSet).toBe('')
      expect(vectorFigure.currentSrc).toContain(`/api/media/file/${seed.vector.filename}`)
      expect(vectorFigure.naturalWidth).toBe(120)

      const cls = await page.evaluate(() => (window as unknown as { __imageCls: number }).__imageCls)
      if (cls >= 0.01) {
        console.log('layout-shift entries', await page.evaluate(() => (window as unknown as { __imageClsEntries?: unknown[] }).__imageClsEntries))
      }
      expect(cls).toBeLessThan(0.01)
      expect(derivativeTypes.some((type) => type.includes('avif') || type.includes('webp'))).toBe(true)
      await context.close()
      await measureCardAndFixedGroups(browser, viewport)
    })
  }

  test('measures post cards and fixed raster density delivery', async ({ page }) => {
    await page.setViewportSize({ height: 900, width: 1280 })
    await page.goto(`${baseURL}/blog`, { waitUntil: 'networkidle' })
    const card = await imageMeasurement(page, '.card-media img')
    expect(card.complete).toBe(true)
    expect(card.srcSet).toContain('/image?')
    expect(card.encodedBodySize).toBeLessThan(200 * 1024)

    const avatar = await imageMeasurement(page, '.avatar img')
    expect(avatar.srcSet).toMatch(/\d+x/)
    expect(avatar.encodedBodySize).toBeLessThan(75 * 1024)

    const logo = await imageMeasurement(page, 'img.site-logo')
    expect(logo.srcSet).toMatch(/\d+x/)
    expect(logo.encodedBodySize).toBeLessThan(75 * 1024)
  })

  test('measures slide media sizes after reveal layout and prioritizes initial media', async ({ page }) => {
    await page.setViewportSize({ height: 900, width: 1280 })
    await page.goto(`${baseURL}${seed.slidePath}`, { waitUntil: 'networkidle' })
    await expect(page.locator('.slide-deck[data-ready]')).toBeVisible()
    const image = page.locator('.slide-deck .slides img').first()
    await expect(image).toBeVisible()
    await expect(image).toHaveAttribute('loading', 'eager')
    await expect(image).toHaveAttribute('fetchpriority', 'high')

    const measured = await imageMeasurement(page, '.slide-deck .slides img')
    const declared = Number(/^(\d+)px$/.exec(measured.sizes)?.[1])
    expect(declared).toBeGreaterThan(0)
    expect(Math.abs(declared - measured.width)).toBeLessThanOrEqual(2)
    expect(measured.encodedBodySize).toBeLessThan(350 * 1024)

    const transportMarkup = await page.evaluate(() =>
      Array.from(document.querySelectorAll('[data-background-image], video[poster], [style*="background-image"]'))
        .map((element) => element.outerHTML)
        .join('\n'),
    )
    expect(transportMarkup).toContain('/api/media/file/')
    expect(transportMarkup).not.toMatch(/media:\d+/)

    await page.setViewportSize({ height: 740, width: 800 })
    await expect.poll(async () =>
      Number(/^(\d+)px$/.exec((await imageMeasurement(page, '.slide-deck .slides img')).sizes)?.[1]),
    ).not.toBe(declared)
  })

  test('serves original non-HTML representations with accurate metadata', async ({ page, request }) => {
    const feed = await request.get(`${baseURL}/rss.xml`)
    expect(feed.ok()).toBe(true)
    const xml = await feed.text()
    expect(xml).toContain(`length="${seed.wide.filesize}"`)
    expect(xml).toContain(`type="${seed.wide.mimeType}"`)
    expect(xml).toContain(seed.wide.filename ?? '')

    await page.goto(`${baseURL}${seed.pagePath}`)
    const favicon = page.locator('link[rel="icon"]')
    await expect(favicon.first()).toHaveAttribute('type', 'image/x-icon')
    await expect(favicon.first()).toHaveAttribute('href', new RegExp(seed.favicon.filename ?? 'favicon'))

    await page.goto(`${baseURL}${seed.jobPath}`)
    const jsonLd = await page.locator('script[type="application/ld+json"]').allTextContents()
    const jobLd = jsonLd
      .map((text) => {
        try { return JSON.parse(text) as Record<string, unknown> } catch { return undefined }
      })
      .find((entry) => entry?.['@type'] === 'JobPosting') as {
        hiringOrganization?: { logo?: string }
      } | undefined
    expect(jobLd?.hiringOrganization?.logo).toContain(`/api/media/file/${seed.logo.filename}`)
    expect(jobLd?.hiringOrganization?.logo).toMatch(/^https?:\/\//)
  })

  test('selects counter-orientation crops and authored variants by viewport orientation', async ({ browser }) => {
    const portraitContext = await browser.newContext({
      deviceScaleFactor: 2,
      viewport: { height: 844, width: 390 },
    })
    const portraitPage = await portraitContext.newPage()
    await portraitPage.goto(`${baseURL}${seed.pagePath}`, { waitUntil: 'networkidle' })

    // automatic art direction: the landscape hero serves its portrait crop
    const hero = await imageMeasurement(portraitPage, '.page-hero-media img')
    expect(hero.currentSrc).toContain('crop=portrait')

    // authored variant: the raw HTML picture selects the uploaded portrait media
    const authoredFigure = await imageMeasurement(portraitPage, '.page-body figure:nth-of-type(2) img')
    expect(authoredFigure.currentSrc).toContain(`/image?id=${seed.portrait.id}&`)
    expect(authoredFigure.currentSrc).not.toContain('crop=')
    await portraitContext.close()

    const landscapeContext = await browser.newContext({
      deviceScaleFactor: 1,
      viewport: { height: 700, width: 1280 },
    })
    const landscapePage = await landscapeContext.newPage()
    await landscapePage.goto(`${baseURL}${seed.pagePath}`, { waitUntil: 'networkidle' })
    const landscapeHero = await imageMeasurement(landscapePage, '.page-hero-media img')
    expect(landscapeHero.currentSrc).not.toContain('crop=portrait')
    const landscapeFigure = await imageMeasurement(landscapePage, '.page-body figure:nth-of-type(2) img')
    expect(landscapeFigure.currentSrc).toContain(`/image?id=${seed.wide.id}&`)
    await landscapeContext.close()
  })
})
