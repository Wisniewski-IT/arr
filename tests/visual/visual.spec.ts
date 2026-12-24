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
const settle = async (page: Page) => {
  await page.waitForLoadState('load')
  await page.evaluate(async () => {
    await document.fonts.ready
    // scroll the full height once so lazy images below the fold enter the
    // viewport and start loading — they never fire load/error otherwise
    await new Promise<void>((resolve) => {
      let y = 0
      const step = () => {
        y += window.innerHeight
        window.scrollTo(0, y)
        if (y < document.body.scrollHeight) {
          setTimeout(step, 50)
        } else {
          window.scrollTo(0, 0)
          resolve()
        }
      }
      step()
    })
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
  await page.addStyleTag({
    content: '.wit-space, .wit-cube { display: none !important }',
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
  await settle(page)
  const masked = withGlobalMasks(entry).mask ?? []
  await expect(page).toHaveScreenshot(`${entry.name}-${viewportName}.png`, {
    animations: 'disabled',
    fullPage: true,
    mask: masked.map((selector) => page.locator(selector)),
  })
}

for (const viewport of VIEWPORTS) {
  test.describe(viewport.name, () => {
    test.use({ viewport: { height: viewport.height, width: viewport.width } })
    for (const entry of PAGES) {
      test(entry.name, async ({ page }) => capture(page, entry, viewport.name))
    }
  })
}
