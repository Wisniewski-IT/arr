import { expect, test, type Page } from '@playwright/test'

import { PAGES, VIEWPORTS, withGlobalMasks, type VisualPage } from './inventory'

// Visual comparison captures. Snapshots (= the accepted set) live in
// visual.spec.ts-snapshots/ and are never mutated by a comparison run;
// `npm run test:visual:accept` is the deliberate promotion step.
//
// Stability contract:
//   - animations: 'disabled' freezes CSS animations/transitions
//   - fonts and images are settled before the capture
//   - randomized/animated/async regions are masked (see inventory.ts)
const settle = async (page: Page, entry: VisualPage) => {
  await page.waitForLoadState('load')
  await page.evaluate(async () => {
    await document.fonts.ready
    // lazy images are switched to eager instead of scrolling them into
    // view: scrolling disturbs scroll-driven state (scrollspy highlights,
    // sticky headers) and makes captures race observer callbacks
    for (const image of Array.from(document.images)) {
      if (image.loading === 'lazy') image.loading = 'eager'
    }
    const pending = Array.from(document.images)
      .filter((image) => !image.complete)
      .map(
        (image) =>
          new Promise((resolve) => {
            image.addEventListener('load', resolve, { once: true })
            image.addEventListener('error', resolve, { once: true })
          }),
      )
    // hard cap: a broken image must not stall the capture forever
    await Promise.race([
      Promise.all(pending),
      new Promise((resolve) => setTimeout(resolve, 5000)),
    ])
  })
  // wit-space/wit-cube are nondeterministic in every aspect — including
  // their own bounds, so even the mask box shifts between captures. Remove
  // them from the layout entirely; the rest of the page stays verified.
  // embedded slide decks (reveal.js) are JS-driven interactive embeds like
  // wit-space — hidden everywhere except on the slide template itself,
  // where the standalone deck is the content under test (stable there)
  const hideDecks = entry.path.startsWith('/templates/slide')
    ? ''
    : ', .slide-deck'
  await page.addStyleTag({
    content: `.wit-space, .wit-cube${hideDecks} { display: none !important }`,
  })
  // client-side hydration (bubbles, decks, tooltips) settles behind load;
  // a short fixed beat is cheaper and more reliable than per-widget probes
  await page.waitForTimeout(1500)
}

const capture = async (page: Page, entry: VisualPage, viewportName: string) => {
  const response = await page.goto(entry.path, { waitUntil: 'load' })
  test.info().annotations.push({
    type: 'status',
    description: String(response?.status()),
  })
  expect(response?.status(), `GET ${entry.path}`).toBe(200)
  await settle(page, entry)
  const masked = withGlobalMasks(entry).mask ?? []
  await expect(page).toHaveScreenshot(`${entry.name}-${viewportName}.png`, {
    animations: 'disabled',
    fullPage: true,
    mask: masked.map((selector) => page.locator(selector)),
    // anti-alias noise floor: wide-viewport captures of dense showcase pages
    // produce isolated single-level pixel differences (subpixel text raster)
    // even in fully static content. 0.1 per-channel kills the noise while
    // real regressions — structural, large-area, high-contrast — are far
    // above it. applies to the stability check and the comparison alike.
    threshold: 0.1,
    // subpixel text rasterization (LCD antialiasing fringe) shifts between
    // captures at fractional layout offsets — hundreds of isolated pixels,
    // worst-case ~0.01% of a capture. 0.1% passes noise but still fails any
    // component-sized regression, which is what this suite exists for.
    maxDiffPixelRatio: 0.001,
  })
}

for (const viewport of VIEWPORTS) {
  test.describe(viewport.name, () => {
    test.use({
      viewport: { height: viewport.height, width: viewport.width },
      // DPR decides which srcset candidate the browser picks — it is part
      // of the verification matrix, not a cosmetic detail
      deviceScaleFactor: viewport.dpr,
    })
    for (const entry of PAGES) {
      test(entry.name, async ({ page }) => capture(page, entry, viewport.name))
    }
  })
}
