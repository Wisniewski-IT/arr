// Page inventory for visual captures. `mask` selectors cover elements that
// are randomized, animated or third-party-rendered — they are blacked out
// in every capture so the rest of the page stays verifiable. Extend
// VIEWPORTS and PAGES as needed; everything else adapts.
export type VisualPage = {
  name: string
  path: string
  mask?: string[]
}

// The viewport/DPR pairs are the reference verification matrix of the
// responsive-images spec (+wit/specs/arr/images/spec.md) — keep them in
// sync: the srcset candidate a browser picks depends on both width and
// DPR, so a combination missing here is an image path never verified.
// The CSS layout breakpoints (48rem=768px, 80rem=1280px) are matrix rows.
export const VIEWPORTS = [
  { name: 'narrow-320', width: 320, height: 568, dpr: 1 },
  { name: 'mobile-360', width: 360, height: 800, dpr: 3 },
  { name: 'tablet-768', width: 768, height: 1024, dpr: 1 },
  { name: 'tablet-768-retina', width: 768, height: 1024, dpr: 2 },
  { name: 'laptop-1280', width: 1280, height: 800, dpr: 1 },
  { name: 'laptop-1280-retina', width: 1280, height: 800, dpr: 2 },
  { name: 'desktop-1920', width: 1920, height: 1080, dpr: 1 },
  { name: 'wide-2560', width: 2560, height: 1440, dpr: 1 },
]

// /wit-space is deliberately absent: the component animates continuously
// in JavaScript (not just CSS), so playwright never observes two identical
// frames and no stable capture exists. Everything else animated/random is
// masked instead.
//
// masks applied on every page: wit-space (also embedded, e.g. the home hero)
// is runtime-seeded with Math.random and JS-animated — no deterministic frame
// exists, so the whole organism is excluded wherever it appears; same for the
// wit-cube wireframe; mermaid diagrams render asynchronously in the browser.
const GLOBAL_MASKS = ['pre.mermaid']

export const withGlobalMasks = (page: VisualPage): VisualPage => ({
  ...page,
  mask: [...GLOBAL_MASKS, ...(page.mask ?? [])],
})

export const PAGES: VisualPage[] = [
  { name: 'home', path: '/' },
  { name: 'faq', path: '/faq' },
  { name: 'contact', path: '/contact' },
  { name: 'team-crew', path: '/team/crew' },
  { name: 'blog-archive', path: '/blog' },
  { name: 'blog-post', path: '/blog/manfred/review-workflow-draft-preview' },
  { name: 'components', path: '/components' },
  { name: 'styleguide-atoms', path: '/styleguide/atoms' },
  { name: 'styleguide-molecules', path: '/styleguide/molecules' },
  { name: 'styleguide-organisms', path: '/styleguide/organisms' },
  { name: 'template-dashboard', path: '/templates/dashboard' },
  { name: 'template-docs', path: '/templates/docs' },
  { name: 'template-features', path: '/templates/features' },
  { name: 'template-pricing', path: '/templates/pricing' },
  { name: 'template-jobs-list', path: '/templates/jobs-list' },
  { name: 'template-journey', path: '/templates/journey' },
  { name: 'template-hero', path: '/templates/hero' },
  { name: 'template-showcase', path: '/templates/showcase' },
  { name: 'template-contact', path: '/templates/contact' },
  { name: 'template-slide', path: '/templates/slide' },
  { name: 'template-default', path: '/templates/default' },
]
