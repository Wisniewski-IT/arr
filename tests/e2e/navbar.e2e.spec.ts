import fs from 'fs/promises'
import path from 'path'

import { expect, test } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config.js'
import type { Structure, Theme } from '../../src/payload-types'

const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
const baseURL = 'http://localhost:3000'
const sourceRepo = 'arr-navbar-e2e'

type PayloadInstance = Awaited<ReturnType<typeof getPayload>>

type ThemeSnapshot = {
  consent?: Theme['consent']
  cssDark?: null | string
  cssLight?: null | string
  favicon?: null | number
  logo?: null | number
  meta?: Theme['meta']
  tracking?: Theme['tracking']
}

type NavigationSnapshot = {
  data: Structure['data']
  id: number
  status?: Structure['_status']
} | null

const relationshipId = (value: unknown) =>
  typeof value === 'number'
    ? value
    : value && typeof value === 'object' && 'id' in value && typeof value.id === 'number'
      ? value.id
      : null

const deleteWhere = async (
  payload: PayloadInstance,
  collection: 'media' | 'pages' | 'structures',
  where: Record<string, unknown>,
) => {
  await payload.delete({ collection, overrideAccess: true, where: where as never }).catch(() => undefined)
}

async function seedNavbarContent(payload: PayloadInstance) {
  const logoData = await fs.readFile(path.join('tests/fixtures/images', 'logo-wide.png'))
  const logoName = `${suffix}-logo-wide.png`
  const logo = await payload.create({
    collection: 'media',
    data: {
      alt: 'Navbar logo fixture',
      sourceHash: `e2e-${suffix}-logo`,
      sourcePath: `media/${logoName}`,
      sourceRepo,
    },
    file: { data: logoData, mimetype: 'image/png', name: logoName, size: logoData.length },
    overrideAccess: true,
  })

  const pagePath = `/navbar-proof-${suffix}`
  const paragraphs = Array.from({ length: 40 }, (_, index) =>
    `Scroll filler paragraph ${index + 1}. The navbar proof page needs enough content to exceed the viewport.`,
  ).join('\n\n')
  await payload.create({
    collection: 'pages',
    data: {
      _status: 'published',
      markdownRaw: `# Navbar proof\n\n${paragraphs}`,
      path: pagePath,
      slug: `navbar-proof-${suffix}`,
      sourcePath: `navbar-proof-${suffix}.md`,
      sourceRepo,
      title: 'Navbar proof',
    },
    overrideAccess: true,
  })

  return { logo, pagePath }
}

test.describe.configure({ mode: 'serial' })

test.describe('sticky shrinking navbar', () => {
  let createdNavigationId: null | number = null
  let pagePath = ''
  let payload: PayloadInstance
  let previousNavigation: NavigationSnapshot = null
  let previousTheme: ThemeSnapshot = {}

  test.beforeAll(async () => {
    payload = await getPayload({ config })
    await deleteWhere(payload, 'pages', { sourceRepo: { equals: sourceRepo } })
    await deleteWhere(payload, 'structures', { sourceRepo: { equals: sourceRepo } })
    await deleteWhere(payload, 'media', { sourceRepo: { equals: sourceRepo } })

    const seed = await seedNavbarContent(payload)
    pagePath = seed.pagePath

    const theme = await payload.findGlobal({ slug: 'theme', depth: 0, overrideAccess: true })
    previousTheme = {
      consent: theme.consent,
      cssDark: theme.cssDark,
      cssLight: theme.cssLight,
      favicon: relationshipId(theme.favicon),
      logo: relationshipId(theme.logo),
      meta: theme.meta,
      tracking: theme.tracking,
    }
    const cssLight = await fs.readFile('biti/tokens/build/css/arr-light.css', 'utf8')
    const cssDark = await fs.readFile('biti/tokens/build/css/arr-dark.css', 'utf8')
    await payload.updateGlobal({
      slug: 'theme',
      data: {
        cssDark,
        cssLight,
        logo: seed.logo.id,
      },
      overrideAccess: true,
    })

    const existing = await payload.find({
      collection: 'structures',
      depth: 0,
      limit: 1,
      overrideAccess: true,
      where: { name: { equals: 'navigation' } },
    })
    const navigationData = {
      items: [
        {
          children: [
            { label: 'Submenu one', path: '/submenu-one' },
            { label: 'Submenu two', path: '/submenu-two' },
          ],
          label: 'Home',
          path: '/',
        },
        { children: [], label: 'Blog', path: '/blog' },
      ],
    }
    const current = existing.docs[0]
    if (current) {
      previousNavigation = {
        data: current.data,
        id: current.id,
        status: current._status,
      }
      await payload.update({
        collection: 'structures',
        id: current.id,
        data: {
          _status: 'published',
          data: navigationData,
        },
        overrideAccess: true,
      })
    } else {
      const created = await payload.create({
        collection: 'structures',
        data: {
          _status: 'published',
          data: navigationData,
          name: 'navigation',
          sourcePath: `navigation-${suffix}.yml`,
          sourceRepo,
        },
        overrideAccess: true,
      })
      createdNavigationId = created.id
    }
  })

  test.afterAll(async () => {
    await payload.updateGlobal({
      slug: 'theme',
      data: previousTheme,
      overrideAccess: true,
    }).catch(() => undefined)
    if (previousNavigation) {
      await payload.update({
        collection: 'structures',
        id: previousNavigation.id,
        data: {
          _status: previousNavigation.status,
          data: previousNavigation.data,
        },
        overrideAccess: true,
      }).catch(() => undefined)
    }
    if (createdNavigationId) {
      await payload.delete({ collection: 'structures', id: createdNavigationId, overrideAccess: true }).catch(() => undefined)
    }
    await deleteWhere(payload, 'pages', { sourceRepo: { equals: sourceRepo } })
    await deleteWhere(payload, 'structures', { sourceRepo: { equals: sourceRepo } })
    await deleteWhere(payload, 'media', { sourceRepo: { equals: sourceRepo } })
  })

  test('sticks, compacts without horizontal movement, and restores at top', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { height: 720, width: 1280 } })
    const page = await context.newPage()

    try {
      await page.goto(`${baseURL}${pagePath}`)
      const header = page.locator('.site-header')
      const brand = page.locator('.navbar > .nav-brand')
      const primaryItem = page.locator('.primary-nav > li:first-child > .nav-item')
      const secondPrimaryItem = page.locator('.primary-nav > li:nth-child(2) > .nav-item')
      const actions = page.locator('.navbar > .nav-actions')
      const logo = page.locator('.navbar > .nav-brand img.site-logo')

      await expect(primaryItem).toBeVisible()
      await expect(logo).toBeVisible()
      await expect.poll(async () =>
        logo.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0),
      ).toBe(true)

      const measure = async () => {
        const headerBox = await header.boundingBox()
        const brandBox = await brand.boundingBox()
        const primaryBox = await primaryItem.boundingBox()
        const secondPrimaryBox = await secondPrimaryItem.boundingBox()
        const actionsBox = await actions.boundingBox()
        const logoBox = await logo.boundingBox()
        const logoLayout = await logo.evaluate((image: HTMLImageElement) => ({
          height: Math.round(image.offsetHeight),
          width: Math.round(image.offsetWidth),
        }))
        return {
          actionsX: Math.round(actionsBox?.x ?? Number.NaN),
          brandWidth: Math.round(brandBox?.width ?? Number.NaN),
          headerTop: Math.round(headerBox?.y ?? Number.NaN),
          logoHeight: Math.round(logoBox?.height ?? Number.NaN),
          logoLayoutHeight: logoLayout.height,
          logoLayoutWidth: logoLayout.width,
          logoWidth: Math.round(logoBox?.width ?? Number.NaN),
          position: await header.evaluate((element) => getComputedStyle(element).position),
          primaryHeight: Math.round(primaryBox?.height ?? Number.NaN),
          primaryX: Math.round(primaryBox?.x ?? Number.NaN),
          secondPrimaryX: Math.round(secondPrimaryBox?.x ?? Number.NaN),
        }
      }

      const initial = await measure()
      expect(initial.position).toBe('sticky')
      expect(initial.primaryHeight).toBe(56)
      expect(initial.logoHeight).toBe(40)
      expect(initial.logoWidth).toBe(80)
      expect(initial.logoLayoutHeight).toBe(40)
      expect(initial.logoLayoutWidth).toBe(80)
      expect(initial.brandWidth).toBe(80)

      await page.evaluate(() => window.scrollTo(0, 700))
      await expect(header).toHaveClass(/is-scrolled/)
      await page.waitForTimeout(200)

      const scrolled = await measure()
      expect(scrolled.headerTop).toBe(0)
      expect(scrolled.primaryHeight).toBe(40)
      expect(scrolled.logoHeight).toBe(32)
      expect(scrolled.logoWidth).toBe(64)
      expect(scrolled.logoLayoutHeight).toBe(40)
      expect(scrolled.logoLayoutWidth).toBe(80)
      expect(scrolled.brandWidth).toBe(initial.brandWidth)
      expect(scrolled.primaryX).toBe(initial.primaryX)
      expect(scrolled.secondPrimaryX).toBe(initial.secondPrimaryX)
      expect(scrolled.actionsX).toBe(initial.actionsX)

      await primaryItem.hover()
      const submenuItems = page.locator(
        '.site-nav li > ul .band-anchor > .nav-item, .site-nav li > ul > li:not(.band-spacer) > .nav-item',
      )
      await expect(submenuItems.first()).toBeVisible()
      const submenuHeights = await submenuItems.evaluateAll((items) =>
        items.map((item) => Math.round(item.getBoundingClientRect().height)),
      )
      expect(submenuHeights).toEqual([scrolled.primaryHeight, scrolled.primaryHeight])

      await page.evaluate(() => window.scrollTo(0, 0))
      await expect(header).not.toHaveClass(/is-scrolled/)
      await page.waitForTimeout(200)

      const restored = await measure()
      expect(restored.primaryHeight).toBe(56)
      expect(restored.logoHeight).toBe(40)
      expect(restored.logoWidth).toBe(80)
      expect(restored.primaryX).toBe(initial.primaryX)
      expect(restored.secondPrimaryX).toBe(initial.secondPrimaryX)
      expect(restored.actionsX).toBe(initial.actionsX)
    } finally {
      await context.close()
    }
  })

  test('hides on mouse leave with mouse focus but stays open for keyboard focus', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { height: 720, width: 1280 } })
    const page = await context.newPage()

    try {
      await page.goto(`${baseURL}${pagePath}`)
      const caret = page.locator('.primary-nav > li:first-child > .nav-item .nav-caret')
      const submenu = page.locator('.primary-nav > li:first-child > ul')
      await expect(caret).toBeVisible()

      await caret.click()
      await expect(submenu).toBeVisible()
      await caret.click()
      await expect(caret).toHaveAttribute('aria-expanded', 'false')
      await expect(submenu).toBeVisible()
      const hoverSubmenuBox = await submenu.boundingBox()
      expect(hoverSubmenuBox).not.toBeNull()
      await page.mouse.move((hoverSubmenuBox?.x ?? 0) + 300, (hoverSubmenuBox?.y ?? 0) + 10, { steps: 12 })
      await expect(submenu).toBeVisible()
      await page.mouse.move(640, 600)
      await expect(submenu).toBeHidden()

      await caret.click()
      await expect(submenu).toBeVisible()
      await expect(caret).toHaveAttribute('aria-expanded', 'true')
      const openSubmenuBox = await submenu.boundingBox()
      expect(openSubmenuBox).not.toBeNull()
      await page.mouse.move((openSubmenuBox?.x ?? 0) + 300, (openSubmenuBox?.y ?? 0) + 10, { steps: 12 })
      await expect(submenu).toBeVisible()
      await page.mouse.move(640, 600)
      await expect(submenu).toBeHidden()
      await expect(caret).toHaveAttribute('aria-expanded', 'false')

      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
      const firstNavLink = page.locator('.primary-nav > li:first-child > .nav-item > a')
      await page.locator('.navbar > .nav-brand .site-name').focus()
      await page.keyboard.press('Tab')
      await expect(firstNavLink).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(caret).toBeFocused()
      await expect(submenu).toBeVisible()

      const submenuBox = await submenu.boundingBox()
      expect(submenuBox).not.toBeNull()
      await page.mouse.move((submenuBox?.x ?? 0) + 300, (submenuBox?.y ?? 0) + 10)
      await page.mouse.move(640, 600)
      await expect(submenu).toBeVisible()
    } finally {
      await context.close()
    }
  })
})
