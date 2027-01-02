# Changelog

Changes that ship in the Docker image — new or changed components,
templates, collections, config (`src/`, `next.config.ts`, `package.json`,
`Dockerfile`, …). Anything listed here goes live only after an image
rebuild + redeploy. Content, theme and structure pushes are not tracked.

Add entries under `## Unreleased`.

<!-- markdownlint-disable MD024 -->

## [Unreleased]

## [0.97.9] - 2027-01-01

## [0.97.8] - 2026-12-31

## [0.97.7] - 2026-12-31

## [0.97.6] - 2026-12-30

## [0.97.5] - 2026-12-30

## [0.97.4] - 2026-12-30

## [0.97.3] - 2026-12-30

## [0.97.2] - 2026-12-30

## [0.97.1] - 2026-12-30

## [0.97.0] - 2026-12-30

- Visitor chat: assistant messages can render a configurable avatar image (`CHAT_AVATAR`); the Claudia portrait ships as a stock asset at `/claudia-avatar.png`.

## [0.96.2] - 2026-12-30

- Chat metadata bound: oversized visitor metadata is now measured in serialized UTF-8 bytes before the 2048-byte cap — multi-byte characters can no longer push oversized ancillary data upstream.
## [0.96.1] - 2026-12-30

- Chat abuse limiting: rotating client-controlled session IDs no longer bypasses the hourly cap; valid messages are limited independently to 20/hour per client IP + session and 100/hour per client IP.
- Raw markdown HTML hardening: embedded HTML is sanitized with parser-accurate tag and attribute handling, reveal.js comment directives are constrained, rendered output is verified against the reveal markdown pipeline, and unsafe markdown links or executable fence metadata degrade to inert text instead of executable markup.
- Media visibility hardening: plain-text `media:<id>` mentions outside slide templates no longer count as published image references; exact markdown image placeholders, arr media URLs and intentional slide references still do.
- Theme toggle hydration: the disabled pre-hydration control now uses a stable label across document languages, avoiding English-page hydration mismatch.
- Security hardening: job-posting JSON-LD cannot terminate its script element through job text, and the consent banner privacy link path is constrained to root-relative paths and HTML-attribute-escaped.

## [0.96.0] - 2026-12-29

- IconButton atom gains `density="compact"` for dense UI chrome (header actions, carousel controls): no fixed padded box, the icon renders at the inherited font size. Deliberately below the WCAG 2.5.8 24px target minimum — dense chrome only.

## [0.95.0] - 2026-12-29

- Button: `ghost` variant is now unpadded + transparent (the ghosted pattern — bare icon + text links-style action); atom gains `trailingIcon` for the icon + text + arrow structure, and the icon set gains `arrow-right`.
- Button atom gains optional `icon`/`iconPosition` props (M3 icon as button content); the `IconButton` molecule (labeled icon button) is merged into it and removed — use `<Button icon="…">` instead. The icon-only round M3 `IconButton` atom is unchanged.

## [0.94.3] - 2026-12-26

## [0.94.2] - 2026-12-25

## [0.94.1] - 2026-12-25

## [0.94.0] - 2026-12-25

- Theme toggle: the header/showcase control is now a binary icon button — system-derived until the first activation, then alternating persisted explicit light/dark modes with no selectable system target.

## [0.93.0] - 2026-12-25

- Docs landing: the Design documentation is linked and the entry points follow menu order — Editor, Design, Developer, Blog.
- Navbar submenu dismissal: a hover- or toggle-opened band now closes when the mouse leaves the whole parent item or band even while the caret retains mouse focus; keyboard-visible focus still keeps the band available.

## [0.92.0] - 2026-12-23

### Added

- Orientation art direction: fluid raster images pre-generate attention-cropped counter-orientation derivative sets (portrait 4:5 for landscape originals, landscape 3:2 for portrait originals) and render as `<picture>` with the matching `<source media>` selection; validated authored `<source media>` variants in `<picture>` input are retained and override the automatic crop per condition. Requires image rebuild — crop derivatives generate at upload/push time.

## [0.91.3] - 2026-12-22

## [0.91.2] - 2026-12-22

## [0.91.1] - 2026-12-22

## [0.91.0] - 2026-12-22

- Docs build dependency security: `parse5` is overridden to 8.1.1,
  remediating CVE-2026-133245; the root test lockfile uses the same fixed
  version. The docs build requires a Node version with synchronous
  ES-module loading (`^20.19.0`, `^22.12.0` or `>=24.0.0`).

## [0.90.1] - 2026-12-22

- Fixed-width image derivatives (avatars and other utility contexts) behind
  TLS-terminating reverse proxies: the internal runtime-optimizer call now
  uses the same server over loopback instead of inheriting the externally
  terminated request scheme/host.

## [0.90.0] - 2026-12-21

## [0.89.1] - 2026-12-21

## [0.89.0] - 2026-12-21

- Navbar scrolled-state support: the header script toggles `.is-scrolled`
  while the page is scrolled and removes it at scroll top so the shell theme
  can compact navigation items and the brand image in the sticky state.

## [0.88.0] - 2026-12-21

## [0.87.2] - 2026-12-21

## [0.87.1] - 2026-12-21

## [0.87.0] - 2026-12-21

- Responsive image delivery: media render through one central responsive
  descriptor contract and plain-`img` atom with measured fluid `sizes`,
  width candidates, fixed density descriptors, intrinsic aspect
  reservation, source-aware natural-width handling and declarative
  loading/priority across heroes, figures, cards, avatars, logos, media
  objects, WitSpace, slide decks and normalized raw-HTML/`<picture>`
  fallback images
- Image derivatives: `/image` gateway enforces current media visibility,
  rejects undocumented widths, validates truthful width/format/alpha/frame
  semantics, uses pre-generated static fluid width-ladder derivatives,
  animation-preserving raster derivatives and exact-width logo derivatives,
  keeps fixed utility widths on the bounded runtime path and emits
  transitional public or protected `no-store` cache behavior as applicable
- Media ingestion: image/non-image classification, source-repository-scoped
  hash dedupe, renamed-source resolution, orientation-normalized intrinsic
  dimensions, alpha/animation metadata and an enforced 8 MiB multipart
  source-image boundary with actionable push/admin upload failures
- Media input boundary: external/non-local image URLs are rejected in
  Markdown, raw HTML, complete `<picture>` input and slide embedded-media
  transports; arr-managed raw/slide images and `<picture>` fallbacks are
  normalized responsively while reveal.js background/CSS/poster transports
  resolve original-only local resources
- Media lifecycle: derived reference/visibility projection protects
  draft-only image originals and derivatives from anonymous access, permits
  editor preview with equivalent responsive descriptors, prevents deletion
  of referenced image media and keeps non-image media behavior unchanged
- Job posting dates: day-only `datePosted` and `validThrough` inputs are
  normalized to UTC midnight so JSON-LD calendar dates do not shift with the
  database server's timezone
- Media schema: migration removes the legacy semantic `imageSizes` columns,
  metadata and derivative files after all callers moved to the responsive
  contract; RSS enclosures, JSON-LD logos and favicon metadata continue to
  use stable original resources with accurate canonical URL, MIME type and
  byte metadata

## [0.86.0] - 2026-12-19

## [0.85.0] - 2026-12-19

## [0.84.2] - 2026-12-19

## [0.84.1] - 2026-12-15

## [0.84.0] - 2026-12-15

- Styleguide sections render linked token groups or component showcase
  sections in a table of contents floated into the left viewport gutter
  while the content keeps its centered page column

## [0.83.0] - 2026-12-15

- TableOfContents molecule: sticky on-this-page navigation with nested
  fragment links, scroll-spy current-section state and a reduced-motion-aware
  back-to-top control, documented in the styleguide
- Frontend hydration: inline theme CSS normalizes CRLF line endings and
  WitSpace edge positions use Firefox-stable percentage precision, preventing
  Firefox hydration mismatch warnings
- WitSpace organism: rendering cost reduced through shared edge-rod
  transforms, wider rod spacing, viewport-based animation pausing, deduplicated
  component styles, pooled particle paths, cached scaled paths, flattened fish
  wrappers and skipped aquarium generation in snow mode
- Runtime dependencies are raised or overridden to versions without fixed
  HIGH/CRITICAL findings in the Trivy filesystem baseline, including Next.js
  16.5.1 and sharp 0.35.5
- Production image base moves to Node 22.24.0 on Debian trixie, applies
  available libc/libzstd security updates and removes npm, Yarn and Corepack
  from the runtime stage

## [0.82.0] - 2026-12-14

## [0.81.0] - 2026-12-14

## [0.80.0] - 2026-12-14

- Repository commits are scanned for secrets with pinned Betterleaks through
  a local pre-commit hook and GitHub CI; image publication is scan-gated

- WitSpace organism: browser-session weather guesses use a structured
  condition/intensity/temperature/daylight state derived from timezone, locale,
  season and local time without external location lookups; the always-on check
  lives in the separate weather-guess module

- WitSpace organism: weather condition, intensity, temperature and
  daylight can be overridden per rich-text instance for development and
  testing specimens while the browser-session check still runs

- WitSpace organism: cold-season snow guesses replace the default fish and
  bubble animation with snowfall constrained to the extruded logo solids;
  cold months are November-March in the northern hemisphere and May-September
  in the southern hemisphere. Snow density scales 0.5x/1x/2x/4x for
  none/light/medium/heavy intensity from a base density of 120 flakes;
  individual flakes use the enlarged display size and slow progressively over
  the final 20% of their paths so snowfall lingers and piles up along lower
  logo edges

- WitSpace organism: individual fish gradually scale up or down by at most
  20% in slow randomized intervals, suggesting changes in swimming depth

- Local development/test credentials use scanner-recognized placeholder values
  instead of credential-shaped literals

## [0.79.1] - 2026-12-14

- WitSpace organism: tiny air bubbles rise through the extruded logo solids
  on randomized paths with varied size, speed, phase and fade; the animation
  is disabled for reduced motion

## [0.79.0] - 2026-12-13

- WitSpace organism: small monochrome fish swim on CSS motion paths inside
  the extruded logo solids; each page load has a 76% chance of showing a
  randomized school of six to ten fish, and the animation is disabled for
  reduced motion

## [0.78.0] - 2026-12-13

## [0.77.2] - 2026-12-13

## [0.77.1] - 2026-12-13

## [0.77.0] - 2026-12-13

- Styleguide atoms: horizontal dividers separate component sections and adjacent specimens of different atom types

## [0.76.0] - 2026-12-12

- Styleguide atoms/molecules/organisms: hovering or keyboard-focusing a specimen now opens a component preview with component type, name, variant, fixture details and the rendered contract classes; the showcase template and dev `/components` route remain unchanged
- Styleguide molecules/organisms: horizontal dividers separate component sections

## [0.75.2] - 2026-12-11

## [0.75.1] - 2026-12-11

## [0.75.0] - 2026-12-10

- Styleguide: list and blockquote element specimens removed from the tokens page
- Styleguide: spacing specimens stop at 128px — the unused layout-scale tokens (256px and up) no longer render as examples
- Demo theme: body typeface corrected to IBM Plex Serif (was IBM Plex Sans); list copy stays sans, matching the wit theme
- Styleguide: stroke-width token specimens render as devtools-style boxes with the border ring at token width
- Styleguide: radius token specimens render as larger devtools-style boxes (dotted-outline padding region around a content box) with corners rounded per token
- Styleguide: spacing token specimens render as devtools-style box-model previews (dotted-outline padding region around the content box, padding thickness = token value)

### Added

- Rich-text rendering now routes content tables and quotes through the
  design system: table/tablecell/tablerow converters render the
  token-driven `.data-table` contract instead of payload's default
  markup, which hardcoded inline border/padding styles on every cell
  (inline styles beat all theme rules, so content tables could never be
  token-styled); quote nodes render through the Blockquote atom

- Quote and Blockquote atoms (`.quote` / `.blockquote` contract classes):
  inline `<q>` with optional cite URL, blockquote with flow-content
  children and optional visible attribution footer — showcased in the
  atoms section

### Changed

- Styleguide split into tabbed sub-pages: `/styleguide` keeps the tokens
  (colors, typography), components move to `/styleguide/atoms`,
  `/styleguide/molecules` and `/styleguide/organisms` — a tab navigation
  under the page headline switches between the four sections. The
  showcase component splits into composable ShowcaseAtoms/Molecules/
  Organisms sections; the dev `/components` route and the showcase
  template still render all three composed

- Dev theme switcher moved from the bottom toast zone to headline height
  (top-right, ~10rem) and hidden on mobile (below the 48rem breakpoint)

- Styleguide tokens page now covers the full semantic token surface:
  color families extended with the background, component and icon layers
  (8 new accordion families); new type-scale accordions render every
  size, weight and line-height token at its value; new Spacing & shape
  section shows the full spacing scale as bars, radii and stroke widths
  as specimen boxes. Element specimens (text example, heading levels,
  lists/table/blockquote) stay — they are the only demonstration of the
  text tokens in context. The raw table specimen was removed again — it
  demonstrates no tokens (its styling is legacy hardcoded, not token-driven)
  and the token-driven DataTable organism already covers tables; its
  organisms fixture was expanded into a full standalone example. The
  three token categories (Colors, Typography, Spacing & shape) are now
  themselves closed-by-default accordions nesting their family
  accordions, so the tokens page lands fully collapsed

## [0.74.2] - 2026-12-10

## [0.74.1] - 2026-12-10

## [0.74.0] - 2026-12-09

### Added

- Admin nav: "Homepage" link in the nav header next to the close-menu
  chevron (centered, width-capped, confined to the sidebar width on
  desktop) — replaces the "Back to Website" entry at the bottom of the
  nav groups; plain anchor since leaving the admin needs a full
  navigation

### Fixed

- Docs navbar: removed the duplicate back chevron ("Back to main page")
  in front of the logo — the "Back to website" navbar item remains

## [0.73.0] - 2026-12-09

## [0.72.0] - 2026-12-09

### Added

- Editor shortcut: triple-clicking the site logo on the homepage within
  1.5 s navigates to `/admin` (easter-egg pattern — no keyboard or
  accessibility surface; capture-phase interception keeps normal logo
  behavior intact for single/double clicks and on all deeper pages)
- Built-in `/styleguide` route: every site now serves the living
  styleguide (theme colors, typography, elements, component gallery)
  without needing a content page — all values are CSS-var driven, so it
  always renders in the site's own pushed theme. A content page at
  `/styleguide` (template `styleguide`) still wins and supplies its
  intro markdown. Rendered dynamically at runtime — build-time
  prerendering would freeze the theme logo fixture empty since no
  database exists at build time.

### Performance

- ISR page caching on content routes: pages, job details and blog
  articles now serve cached renders (`s-maxage=86400,
  stale-while-revalidate`) — first hit renders, subsequent hits are
  served from cache (~10-60x faster measured on the production image).
  Publish hooks invalidate affected paths; editor sessions bypass all
  cache layers via Draft Mode. Requires `SITE_URL` configured, otherwise
  renders stay uncached. Consent-gated analytics injection moved to the
  browser so renders carry no per-visitor variance
  (+wit/specs/arr/caching/).
`; move them into a dated section on
release.

## Unreleased

## [0.71.0] - 2026-12-09

## [0.70.0] - 2026-12-09

## [0.69.0] - 2026-12-09

## [0.68.0] - 2026-12-08

## [0.67.0] - 2026-12-08

## [0.66.0] - 2026-12-08

## [0.65.0] - 2026-12-08

## [0.64.0] - 2026-12-08

## [0.63.0] - 2026-12-08

## [0.62.0] - 2026-12-08

### Fixed

- Production image build: the migration entrypoint bundle broke when collection hooks statically imported `next/cache` — Next server internals cannot be esbuild-bundled or executed outside the Next runtime. `next/cache` is now lazy-loaded at runtime and marked external in the migration bundle.

### Performance

- Per-request memoization of document resolutions — `generateMetadata` and the page render no longer run the same find twice within one request (pages, jobs, blog intro/posts, agent profiles).

### Added

- feat: chevron-left control beside the docs ARR logo — returns from `/docs`
  to the public frontend `/`; the docs logo itself still opens the docs landing
  page
- perf: batched link previews — documents with `{preview}` links now
  resolve all previews in at most two queries regardless of link count
  (was: up to two per link, serial); render entries go through the new
  RichContent wrapper (arr/webapp T010)
- fix: derived-cache correctness review — invalidation uses blocking
  `{ expire: 0 }` revalidation (the 'max' profile served stale data on the
  read after publish); 24 h TTL fallback per arr/caching A-FR-004; jobs
  hooks wired; test suite insulated against the dev auto-login auth bypass
- perf: derived-data register for blog/seo scans — `collectionLangs` and
  post filter-term rankings now serve published reads from the framework
  cache (`unstable_cache` + group tags) instead of scanning collections on
  every request; write-path hooks invalidate on publish/unpublish/delete.
  Draft reads bypass the cache (arr/webapp T007–T009)
- fix: dev-server hydration on remote vhosts — `devansible.wit` added to
  `allowedDevOrigins`; without it the Next dev server blocks all JS chunks
  for that origin and no client component ever hydrates (static pages)
- feat: "Back to Website" link in the admin nav — jumps from the Payload admin
  back to the public frontend `/` (vendored nav component)
- feat: dev-platform admin auto-login — `admin.autoLogin` active only when
  `PAYLOAD_DEV_AUTOLOGIN=1` (set in docker-compose dev stacks); the vhost
  flow seeds the dev user (`scripts/test-vhost.sh`), so /admin opens
  logged-in on development platforms. Production images are unaffected.

### Fixed

- Blog tag/category filtering dropped its constraint silently: flat
  sibling `and`/`or` keys in the same Payload `where` object are
  mishandled by query combination, so a filtered index returned all
  posts. `getPostsPage` now nests the filter `or` inside the `and` list.

### Added

- Request-serving data access now funnels through an instrumented
  `getPayload` wrapper (`src/lib/payload.ts`) counting per-request query
  round trips and rows — the measurement harness for the webapp
  performance budgets (`+wit/specs/arr/webapp/`)
- CI gate `scripts/check-webapp-gate.mjs` (wired into `npm run lint`)
  fails on new unpaginated scans, serial awaits in converters and static
  heavy-library imports; existing violations are grandfathered per spec
  task until their migration lands
- `scripts/build-test-image.sh` builds and publishes feature-branch
  images for the local test server: single-arch (fast, no QEMU), branch-
  derived tag `test-<branch>-<sha>`, non-interactive when ghcr.io
  credentials already exist (`GHCR_TOKEN` env or docker login);
  `scripts/publish-ghcr.sh` additionally honors `SKIP_TEST=1`

## [0.61.0] - 2026-12-07

## [0.60.0] - 2026-12-07

## [0.59.0] - 2026-12-07

- Link preview and target attributes are consumed when emphasis resumes
  immediately after the link; inline-code attributes still stay literal.

## [0.58.0] - 2026-12-07

## [0.57.0] - 2026-12-07

## [0.56.0] - 2026-12-06

## [0.55.0] - 2026-12-06

## [0.54.0] - 2026-12-06

## [0.53.0] - 2026-12-06

## [0.52.0] - 2026-12-06

- Featured post cards show the date badge in the footer instead of at
  the card top.
- The admin nav version label now reads `ARR v<version>` (product-name
  casing convention: `+wit/common/conventions/product-names.md`).
- Card links keep the card contract styling — reveal.css's unscoped
  `a:link` rule (`color:#000 !important`) is overridden inside `.card`
  (it leaks site-wide because slide-deck.css is bundled globally).
- Draft previews collapse removed diff entries to a `[ - ]` marker on
  the red diff background — click to expand, click again to collapse.
- Draft previews show word-diff markup only when a published version
  exists — drafts of never-published pages, posts and jobs render
  without diff highlighting instead of marking every word as added.
- Author bylines link the avatar to the author archive as well — it
  shares the name's link and stays out of keyboard/AT order as a
  redundant duplicate.
- The date badge sits in the card footer on every card — previously
  only featured cards moved it off the card top.
- Cards no longer render a "Continue"/"Read more" action link — the
  excerpt ends with a continue icon, card links are not underlined, and
  the card title keeps its text color. `linkLabel` was removed from
  `CardItem`, `PostList` and the blog views.

## [0.51.0] - 2026-12-06

## [0.50.0] - 2026-12-06

## [0.49.0] - 2026-12-06

## [0.48.0] - 2026-12-06

## [0.47.0] - 2026-12-06

### Changed

- Admin collection list headers stay sticky at the top while scrolling
  the list.
- The blog filter treats tags and categories identically: pills merge
  both vocabularies by slug and a selected term matches posts carrying
  it in either field.
- Cards link headline, media and body to the content; cards are labelled
  by their title (`aria-labelledby`), "Read more" is an anchor with
  descriptive text, and card links get visible keyboard focus styles.
- `PostList` gains `columns` (1/2/3, default 2) and `featured` props; the
  blog index features the post tagged `featured` at the top (falling
  back to the newest post) and lists the rest in the two-column layout.

## [0.46.0] - 2026-12-06

## [0.45.0] - 2026-12-06

## [0.44.0] - 2026-12-06

### Added

- Admin navigation shows the running arr version (`arr v<package.json
  version>`) in the bottom-left controls, immediately above logout.

## [0.43.0] - 2026-12-04

## [0.42.0] - 2026-12-04

### Added

- Draft previews for pages, posts and jobs highlight word-level insertions
  and deletions against the last published version with inline `ins`/`del`
  markup.

## [0.41.0] - 2026-11-30

## [0.40.0] - 2026-11-30

### Changed

- Blog index tag filters are inclusive opt-in filters: no tags are hidden
  by default, all pills start inactive, and selecting one or more tags
  narrows the list to matching posts. The first filter row is measured
  responsively; tags that would wrap collapse behind the `+` control
  instead of a fixed top-eight cutoff.

## [0.39.0] - 2026-11-29

### Added

- Docs landing page (`/docs`) shows the arr version it shipped with, read
  from the root `package.json` at docs build time — the visible version
  always matches the running image.

## [0.38.0] - 2026-11-28

## [0.37.0] - 2026-11-28

## [0.36.0] - 2026-11-28

### Added

- `styleguide` page template: renders the site's own theme as a living
  styleguide — color swatch groups, typography specimens, rendered
  headings/text/table/list elements, plus the full component showcase.
  A `/styleguide` page in a content repo is all a site needs.
- Docs site (`/docs`) gains a top-level **Design** section
  (`/docs/design/`, English + German): tokens and theming, page
  templates, content blocks and the atom/molecule/organism component
  reference.

### Changed

- Docs site (`/docs`) uses `arr_logo.svg` in the navbar and
  `arr_logo_favicon.svg` as favicon instead of the Docusaurus default.
- Display/heading typeface switched from Inter to Outfit everywhere the
  wit theme applies: `make publish` font upload/override (seo-wit
  sites), the demo-content pusher, the biti wit token source and the
  vendored docs fonts. Inter webfont files removed.

## [0.35.0] - 2026-11-28

## [0.34.0] - 2026-11-28

## [0.33.0] - 2026-11-28

## [0.32.0] - 2026-11-28

## [0.31.0] - 2026-11-28

## [0.30.0] - 2026-11-28

## [0.29.0] - 2026-11-27

## [0.28.0] - 2026-11-27

## [0.27.0] - 2026-11-26

### Added

- `src/plugins/jobs/` — Payload mirror of the WP *Job Postings* plugin
  (spec `+wit/specs/arr/jobs/`): synced `jobs` collection with the
  schema.org field set, public list/detail routes (`/karriere` default,
  `path`-driven like posts), `JobPosting` JSON-LD, and an apply form
  (`POST /jobs-apply`) storing `job-applications` + private
  `job-attachments` uploads with honeypot, file allowlist and
  `payload.email` notification. Jobs join the review/publish flow and
  the sitemap.
- `jobs-list` page template renders the filtered job list wherever the
  content repo places it.

### Changed

- Color mode defaults to the system setting (`prefers-color-scheme`)
  when no preference is stored; choosing "System" removes the stored
  `arr.theme` value instead of saving it.

## [0.26.0] - 2026-11-26

## [0.25.0] - 2026-11-25

### Added

- `src/plugins/plugin-template/` — inert Payload plugin skeleton
  (options type + `enabled` flag, spread-safe config extension, chained
  `onInit`, `slug` for cross-plugin discovery) registered in
  `payload.config.ts`; the vetted boilerplate for future arr plugins
  (spec `+wit/specs/arr/plugin-template/`).

## [0.24.0] - 2026-11-25

### Added

- Link preview tooltips (D09 attribute syntax): `[text](path){preview}`
  renders the link inside a `RichTooltip` hover card — a `#fragment`
  href previews the section under the heading carrying that `{#anchor}`
  id, a plain path the linked page's meta description (posts: excerpt).
  `{preview="…"}` shows literal text instead. Stamped as `fields.preview`
  on link nodes (`applyLinkAttributes`), resolved server-side via
  `getLinkPreview`; misses and invalid values degrade to a plain link /
  literal text.

## [0.23.0] - 2026-11-25

## [0.22.0] - 2026-11-25

### Changed

- Blog index filter lists tags instead of categories: the top 8 tags by
  post count are shown as pills, a "+" pill expands the full
  tag list, and `?hide=`/`DEFAULT_EXCLUDED_TAGS` now hide posts by tag
  (default: `daily`, `diary`, `update`).

## [0.21.0] - 2026-11-24

## [0.20.0] - 2026-11-24

## [0.19.0] - 2026-11-24

## [0.18.0] - 2026-11-24

## [0.17.0] - 2026-11-24

### Fixed

- Missing migration for `theme.meta.lang` and `meta.noindex` on
  `pages`/`posts` (fields added in `e206ca1` but never migrated — every
  query on `pages`, `posts` and `theme` 500'd with
  `column "meta_noindex" does not exist` / `"meta_lang" does not exist`
  on all deployed sites). Generated
  `20261124_203038_add_theme_meta_lang_noindex`; the entrypoint's
  `payload migrate` applies it on the next deploy.

## [0.16.0] - 2026-11-24

## [0.15.0] - 2026-11-22

## [0.14.0] - 2026-11-22

## [0.13.0] - 2026-11-22

### Added

- Canonical `rel=canonical`, `og:url` and hreflang `languages`/`x-default`
  on pages, posts and all blog archive routes — translation siblings are
  resolved from the `/<lang>/<rest>` path convention and emitted only
  when a published doc exists (`src/lib/seo.ts`).
- `theme.meta.lang` (site.yml `lang:` → `payloadtools site`) selects the
  default content-tree language; `<html lang>` uses it and a
  `beforeInteractive` script corrects it on `/<lang>/` routes.
- `meta.noindex` on `pages`/`posts` (front matter `noindex: true` →
  `payloadtools` sync) serves `robots noindex` and drops the doc from
  `sitemap.xml`; the `/blog` archive routes (index, author, taxonomy —
  including `/<lang>/blog` mirrors) serve `robots noindex`
  unconditionally and leave the sitemap entirely.

- `/blog` and `/<lang>/blog` indexes render a `FilterBar` row of
  category pills (`?hide=<slugs>`) — every category active by default
  except `daily` and `wordpress`; posts carrying an inactive category
  are excluded
  server-side, and `Pill` gained an `active`/`aria-pressed` state.
- `FilterBar` renders its `SearchField` only when `searchPlaceholder`
  is given.

### Removed

- `TranslationNotice` on `/<lang>/blog/…` posts — the injected
  machine-translation disclaimer hardcoded the English→German direction,
  which is wrong on sites whose default content tree is not English.

### Fixed

- `/publish` redirects resolved against the container listen origin
  (`http://0.0.0.0:3000/…`) — the Location base now uses the same
  public-origin resolution as canonical output (`SITE_URL` /
  `NEXT_PUBLIC_SERVER_URL`, then forwarded/host headers).
- `getSiteUrl` prefers `NEXT_PUBLIC_SERVER_URL` over forwarded-host, so
  sitemap/robots/feeds and canonicals emit the canonical host even when
  a request arrives on an alias (e.g. `www.`) host.

## [0.12.0] - 2026-11-21

## [0.11.0] - 2026-11-20

## [0.10.0] - 2026-11-20

## [0.9.0] - 2026-11-20

### Fixed

- `/docs` rewrites now cover non-trailing-slash directory URLs
  (`/docs/de`, `/docs/dev/intro` → their `index.html`) — they previously
  fell through to the app catch-all and 404ed.
- Docs site branding switched from the generic `arr` token set to `wit`
  (`wit-light/dark.css`, Inter + Roboto Serif webfonts vendored into
  `docs/src/css/fonts/`); biti `shell.css` leaks into Docusaurus chrome
  are scoped back (`.navbar` band reservation and the `p, ul, ol` list
  margin that detached the language dropdown from its hoverable
  trigger).

## [0.8.0] - 2026-11-20

## [0.7.0] - 2026-11-20

### Fixed

- `src/lib/review.ts`: `getViewer()` now awaits `headers()` before
  initializing Payload — during `next build` static generation the
  headers promise suspends (route marked dynamic), so Payload init is
  never reached without env. Fixes the image build failing on
  `missing secret key` while prerendering `/blog`.

## [0.6.0] - 2026-11-20

## [0.5.0] - 2026-11-20

## [0.4.0] - 2026-11-20

## [0.3.0] - 2026-11-20

### Added

- Docs-as-code documentation site (spec `+wit/specs/arr/docusaurus/`): a
  Docusaurus project in `docs/` whose static export is built inside the
  image (`docs-builder` Dockerfile stage) into `public/docs/` and served
  anonymously at `/docs/` on every instance via `next.config.ts` rewrites
  (`/docs*` directory URLs → `index.html`). Content areas: developer
  docs (`/docs/dev/`), editor docs (`/docs/editor/`, English + German via
  `docs/i18n/`) and a release-notes blog (`/docs/blog`, RSS/Atom).
  Offline full-text search (`@easyops-cn/docusaurus-search-local`),
  per-release doc versioning (`npm run docusaurus docs:version`), biti
  token branding via `docs/src/css/custom.css`, Vale prose linting +
  docs build in `.github/workflows/docs.yml`. Local:
  `npm run docs:dev` / `npm run docs:build`.

- Preview-confirm flow (spec `+wit/specs/arr/preview-confirm/`): an
  `editor` session (the `/admin` login — the `payload-token` cookie is
  domain-scoped) now sees the latest draft version everywhere on the
  frontend, not only under Draft Mode. Any page/post whose latest
  version is a draft shows a floating "Entwurf — noch nicht
  veröffentlicht" banner with a publish button (`DraftBanner`), and
  `/review` lists every pending document across `pages`, `posts` and
  `structures` with a link to its draft view plus a per-row publish
  form. `POST /publish` requires an editor session and runs the normal
  server-side update path (`enforceEditorPublish` + `afterChange`
  hooks); from review context it advances to the next pending document.
  No batch publish, no new role, no schema change.

- Admin nav "Review new" entry (`admin.components.Nav` →
  `components/admin/review-nav.tsx`): vendored `DefaultNav` that inserts
  an editor-only link to the frontend `/review` index directly after the
  Media entry. `getNavPrefs`/`SettingsMenuButton` are reimplemented
  locally because they are not in the `@payloadcms/next` exports — keep
  in step with Payload upgrades. `/review` is not linked anywhere on the
  public frontend.

- Cookie consent banner (D12): TDDDG opt-in gating via
  `vanilla-cookieconsent` v3 (`organisms/consent-manager.tsx`,
  `molecules/consent-settings-button.tsx`). The banner + preferences
  modal render only when a consent-gated service is configured —
  `tracking.google` in v1. gtag.js is emitted only after `analytics`
  consent: SSR reads `cc_cookie` (`lib/consent.ts`); live accept
  injects the tag without reload; withdrawal reloads the page and the
  lib's auto-clear strips `_ga*` cookies. Texts ship bundled de/en
  (`autoDetect: 'document'`); styling maps the lib's `--cc-*` vars onto
  site tokens (`app/(frontend)/consent.css`). "Cookie-Einstellungen" is
  auto-appended to the footer legal row — rendered even when no footer
  structure doc exists. `site.yml` gains `consent.privacy_path` →
  `theme.consent.privacyPath` (payloadtools `site`, merged); migration
  `add_theme_consent`.

- Google Tag (GA4) tracking per site: `theme.tracking.google` holds a
  gtag.js id (`G-…`, `GT-…`, `AW-…`, `DC-…`), pushed from `site.yml`
  `tracking:` via `payloadtools site` (merged — admin-set ids survive).
  The frontend loads `gtag.js` + `gtag('config', <id>)` only when a
  valid id is set (validated before emit — the stored value reaches a
  `<script src>`). Note: loading it unconditionally is a consent
  question under TDDDG/DSGVO — whether an id is configured is a
  per-site owner decision.

- Google Search Console sitemap resubmission: debounced `afterChange`/
  `afterDelete` hooks on `pages`/`posts` (`hooks/resubmitSitemap.ts`)
  call the Search Console API `sitemaps.submit`
  (`lib/searchConsole.ts` — service-account JWT per RFC 7523, no extra
  dependency) whenever a write touches a document that is or was
  published; draft-only writes are skipped. Enabled only when
  `GSC_SITE`, `GSC_CLIENT_EMAIL` and `GSC_PRIVATE_KEY` are all set — the
  service account e-mail must be a user on the SC property. The
  submitted sitemap URL uses the public origin
  (`NEXT_PUBLIC_SERVER_URL`, then `SITE_URL`, then the request origin;
  `GSC_SITE`-derived as last resort) — never the container listen
  address. robots.txt discovery + `<lastmod>` remain the baseline;
  resubmission only brings Google's sitemap refetch forward, it does
  not guarantee indexing.

- Markdown attribute syntax (`lib/markdownAttributes.ts`): `## Title
  {#some-id}` renders as `<h2 id="some-id">` and
  `[text](url){target="_blank"}` overrides the link-target policy
  (absolute `http(s)` → new tab, otherwise same tab — D08). The
  `markdownToContent` hook stamps anchors as `id` on heading nodes and
  targets as `fields.target` on link nodes; the JSX converters emit the
  attributes, and anchored headings get `scroll-margin-top`. Headings
  without `{#id}` render without an `id` (no slugger fallback); links
  without `{target}` follow the URL rule. Rollout note: an unchanged
  `markdownRaw` is a sync no-op and does not regenerate `content`, so
  already-synced pages like `/faq/glossar` need a touched source file
  (or forced push) to pick up anchors; saving `content` in `/admin`
  also drops the extra `id`/`target` keys until the next markdown sync
  (read model — consistent with synced-field doctrine).

- Slide presentations: a `slide` template renders HedgeDoc slide-mode
  markdown as an embedded reveal.js deck (`---`/`----` separators,
  `Note:` speaker notes, `<!-- .slide: -->` attributes, mermaid blocks,
  raw HTML; fullscreen toggle included). `posts` gains `template` +
  `slideOptions`, `pages` gains `slideOptions` — the sync tool maps
  front matter `type: slide` to `template: slide` and pushes
  `slideOptions` verbatim.

- `/<name>.vcf` at the domain root serves vCards synced from the
  content repo (`media/<name>.vcf`) as `text/vcard` attachments.
  `next.config` rewrites `*.vcf` to `/vcf/<name>` where a route handler
  resolves the media doc by `sourcePath` — re-uploads are picked up
  even when Payload dedupes the stored filename (`name-1.vcf`, …).

- M3 component parity with the biti `src/components/ui` catalog,
  re-implemented as contract-class components (no Radix/Tailwind —
  native `<dialog>`/`<details>`/`<input type="range">` + shell.css
  hooks). New atoms: `Ripple`, `Fab`, `IconButton` (icon-only, M3
  variant — distinct from the labeled molecule of the same name),
  `Slider` + `RangeSlider`; `Progress` gains `variant="circular"` +
  `indeterminate`. New molecules: `Chip` + `ChipSet`,
  `SegmentedButton`/`Set` (single + multi), `SplitButton`, `Toolbar`,
  `FabMenu`; `Tabs` gains `variant="secondary"`, `Checkbox` gains
  `indeterminate`. New organisms: `Carousel`, `DatePicker` (own
  `Calendar` grid, single + range), `TimePicker` (input + clock dial),
  `SearchBar`/`SearchView`, `NavigationRail`, `NavigationBar`,
  `RichTooltip`; `Drawer` gains `side` (`left`/`bottom`) and
  `modal={false}` (standard sheet). Theme signature components ported
  from biti: `WitCube`, `WitSpaceSmall` (wit) and `BlueprintPanel`,
  `PressureGauge`, `Gear` (trurl) — recorded in
  `scripts/biti-ports.json`. Styling lives in biti `tokens/shell.css`
  (new contract classes: `.fab`, `.iconbtn`, `.slider`, `.range-slider`,
  `.chip(s)`, `.segmented`, `.splitbtn`, `.toolbar`, `.fabmenu`,
  `.drawer-*` side variants, `.carousel`, `.navrail`, `.bottomnav`,
  `.rich-tooltip`, `.searchbar`/`.searchview`, `.datepicker`/`.calendar`,
  `.timepicker`/`.tp-*`, `.blueprint`, `.gauge`, `.gear`,
  `.tabs-secondary`, `.showcase-themes`) — needs a token rebuild +
  theme repush to render styled.

- `/components` showcase: covers the new components and now embeds the
  theme controls (`ThemeToggle` + `ThemeSwitcher`) at the top via a
  `themeControls` prop; the floating `ThemeSwitcher` stays in sync via
  an `arr:theme-variant` event.

### Changed

- `PageHero` redesigned after the Biti-WIT Figma `Hero`: with hero
  media present it now renders as a full-bleed band capped at 35vh
  (`.page-hero--media`) — cover image + tint/readability scrim +
  `page-hero-message` block (title + lead in light heading type) with
  the open-frame corner accent; without media it keeps the plain text
  header. The accent is `public/open-frame.svg` — the Dockerfile now
  copies `public/` into the image (was commented out) so root-level
  static assets are served. Styling lives in biti `tokens/shell.css`
  (`.page-hero-media`, `.page-hero-message`, `.page-hero-frame`) —
  needs a token rebuild + theme repush to render styled.

- `SiteFooter` redesigned after the Biti-WIT Figma `Footer-Nav`:
  top-level `navigation` items now render as centered link columns
  (label = heading, children = links) instead of a flat expanded list,
  and a legal row appears below when a `structures` doc `footer`
  (`{ links: [{ label, path }], copyright }` from
  `<site>/+structure/footer.yml`) exists — it is omitted otherwise.
  Styling lives in biti `tokens/shell.css` (`.site-footer-group`,
  `.site-footer-heading`, `.site-footer-links`, `.site-footer-legal`,
  `.site-footer-legal-links`, `.site-footer-copy`) — needs a token
  rebuild + theme repush to render styled.

- `WitSpace` slowed and softened — pointer-tilt easing `0.12 → 0.035`,
  shear gain/spring/damping reduced (`w * 32 → w * 24`, `0.09 → 0.2`,
  `0.86 → 0.4`). Synced from biti.

### Fixed

- Media uploads via `POST /api/media` failed with `413 Payload Too
  Large` above 1 MB: `src/proxy.ts` applied the JSON body cap to every
  API request. Multipart uploads now get an 8 MB ceiling (images are
  downscaled into `imageSizes` at upload anyway); JSON bodies stay at
  1 MB, and `proxyClientMaxBodySize` in `next.config.ts` is raised to
  `8mb` to match. `/api/media/file/*` responses also gain
  `Cache-Control: public, max-age=31536000, immutable` — Payload sends
  none, so browsers re-downloaded media on every page load (content
  changes get fresh deduped filenames, so immutable is safe).

- Production image crash-loop on boot: `findMigrationDir` prefers
  `src/migrations` — which `withPayload` file-tracing ships into the
  image as `.ts` sources — over the esbuild-bundled `/app/migrations`,
  so plain node died with `ERR_UNKNOWN_FILE_EXTENSION`. The adapter's
  `migrationDir` is now pinned (`src/migrations` in dev,
  `/app/migrations` in the bundled `migrate.js`).

- Theme-init inline script in the root layout now uses `next/script`
  with `strategy="beforeInteractive"` — silences React's "script tag
  while rendering" console error; still injected into `<head>` and run
  before hydration, but at bootstrap rather than during HTML parse.

- Dev hydration dead on `127.0.0.1` — Next 16 blocked `/_next` chunks as
  cross-origin (`allowedDevOrigins` only had `[::1]` + LAN IP), leaving
  every client component inert. Added `127.0.0.1` + `localhost` to the
  allowlist.

- `formatDate` hardcoded `en-GB` — post dates on the German default tree
  showed English month names. It now derives the locale from the post
  path (`/<lang>/blog/…` → that lang, `en` keeps `en-GB`, default `de`).

- Missing migration for `media.source_repo` (field added with the
  security-audit commit but never migrated — every media query 500'd
  with `column "source_repo" does not exist`). Generated
  `20261024_201751_add_media_source_repo`.

- Code block `language` options now cover the markdown fence tags used
  by the content repos (`bash`, `text`, `json`, `sh`, `yml`, `mermaid`,
  …) — pages with such fences failed validation on publish ("Content >
  Language"). `src/editor.ts` now passes a curated `languages` map to
  `CodeBlock` with `defaultLanguage: 'plaintext'`.

### Changed

- `NavList` submenu band markup follows the updated shell.css navbar
  contract: each top-level band now starts with a `.band-spacer` li
  holding `.band-ghosts` (invisible `.nav-brand--spacer` + `.nav-item`
  clones of the bar up to but not including the parent item) plus a
  `.band-anchor` slot that stacks the first band cell on an invisible
  clone of the parent, so it matches the parent's left edge and width.

### Added

- Localized blog trees: `/<lang>/blog/…` routes (index, author, post,
  `kategorie`/`tag` archives — same shape as `/blog`) served through the
  `[[...path]]` catch-all (`src/app/(frontend)/[[...path]]/lang-blog.tsx`).
  `getPostsPage` gained a `pathPrefix` filter; `/blog` and the feeds
  (`src/lib/feed.ts`) now list English `/blog/…` posts only, `/<lang>/blog`
  lists that language's posts. Localized post pages show a machine-
  translation notice (`TranslationNotice`) linking to the English original.
  Shared views extracted to `blog/views.tsx`; sitemap archives derive the
  language root from `post.path`.

### Fixed

- Security audit remediations (`src/`, `wit_pytools/`, CI):
  - `users` collection: explicit `access` block (`editorOnly` incl.
    `unlock`) — Payload defaults previously allowed any authenticated
    principal (incl. the content-bot API key) full users CRUD and unlock.
  - `enforceEditorPublish` now also blocks non-editor `_status: 'draft'`
    demotion of published documents (bot could unpublish live pages).
  - Anonymous reads on `pages`/`posts`/`structures` now constrained to
    `_status: 'published'` (`publishedOrAuthenticated`); `clampPublicFind`
    caps anonymous `find` at `limit ≤ 50`, forces pagination, drops
    `draft=true`.
  - `theme` global: `cssLight`/`cssDark` reject values containing `</`
    (stored `</style><script>` breakout into every page `<head>`).
  - `path`/`author`/`categories`/`tags` reject whitespace/markup chars;
    `sitemap.ts` XML-escapes stored values before emitting `<loc>`.
  - `admin.meta.defaultOGImageType: 'off'` — disables the anonymous
    per-request satori/sharp renderer at `/api/og`.
  - `src/proxy.ts` + `proxyClientMaxBodySize` cap API request bodies
    (Payload buffered JSON unbounded before access checks).
  - `/preview` canonicalizes `path` before the `//` check (backslash/tab
    protocol-relative smuggling); `getSiteUrl` validates the forwarded
    host before emitting it into sitemap/robots/feeds.
  - Blog `?page=` uses `parsePageParam` (integer/finite) — `Infinity`
    and fractions no longer reach the Postgres OFFSET.
  - `users` login `LockedAuth` is rewritten to the generic auth error
    (registered-email oracle removed).
  - `Media` gained `sourceRepo`; `payloadtools` media mirror delete is
    now scoped to the syncing repo, pages/posts upserts refuse docs
    owned by another repo, and all repo scans skip symlinks.
  - `payloadtools site` logo/favicon paths are contained to the repo
    (no `..`/absolute exfil, no symlink upload); markdown/cover image
    resolution checks containment before any filesystem probe;
    `load_dotenv` is pinned to the working directory.
  - `publish-ghcr.sh` tests the pushed digest image instead of a
    separate local build; `build.yml` gains a lint/typecheck test gate
    and a `release` environment before GHCR push.
- SVG media (e.g. the site logo) no longer routed through `/_next/image` —
  the raster optimizer rejects SVG, so `optimizeMediaUrl` now returns the
  raw `/api/media/file/` URL, fixing the broken logo on production.

### Added

- `journey` page template (`src/components/templates/journey.tsx`):
  scroll-scrubbed SVG parallax after the isladjan demo — the body splits
  at every `h2` into `.journey-stage` cards presented over a pinned
  `.journey-scene` backdrop (`src/components/organisms/journey-scene.tsx`,
  client driver writes `--jp`; all motion lives in the new `.journey-*`
  shell.css contract). No JS or reduced motion renders plain stacked
  cards. Select via `template: journey` page front matter.
- SEO plumbing: `/robots.txt` (`app/(frontend)/robots.ts` — allows all,
  disallows `/admin`, `/api`, `/preview`, advertises the sitemap),
  `/sitemap.xml` (`app/(frontend)/sitemap.ts` — published `pages` +
  `posts` plus `/blog` author/category/tag archives) and blog feeds —
  RSS 2.0 at `/rss.xml`, `/feed`, `/index.xml`, Atom at `/atom.xml`
  (`src/lib/feed.ts`). The instance base URL resolves per request from
  `SITE_URL` or the proxy's `x-forwarded-*` headers (`src/lib/site.ts`),
  so no domain is baked into the image.

- `posts` collection (`src/collections/Posts.ts`): blog posts synced from
  `<site>/blog/<agent>/*_webtext*.md` via a new `collections` glob map in
  `.arrcontent.yml` (`wit_pytools/payloadtools`). Front matter adds
  `author` (defaults to the `blog/<agent>/` segment), `date`
  (`publishedAt`), `categories`, `tags`, `excerpt` and `cover`
  (sha256-deduped media doc). Same draft review gate, markdown hook and
  access rules as `pages`; `markdownToContent` now resolves the content
  field from the request collection.
- `/blog` frontend routes: index (`blog/page.tsx`, optional intro from a
  `pages` doc at `/blog`), author view `blog/[author]` (profile from the
  `structures` doc `agents`), single post `blog/[author]/[post]`, and
  taxonomy archives `blog/kategorie/[category]` + `blog/tag/[tag]`
  (labels from the optional `structures` doc `taxonomies`). Pagination
  via `?page=N`; `jsxConverters` moved to `src/lib/jsx-converters.tsx`
  for reuse. New `AuthorLine` molecule, `PostList`/`postToCardItem`
  organism built on `CardGrid`.
- `witSpace` rich-text block on the pages editor
  (`src/blocks/wit-space.ts`): markdown tag syntax
  `<witSpace size="600" maxTilt="15" depth="90" />` via `jsx`
  import/export, rendered by the new `WitSpace` organism
  (`src/components/organisms/wit-space.tsx` — the wit logo extruded
  into a pointer-tilting 3D vector space, ported from biti) through a
  `blocks` entry in `jsxConverters`.
- Components reorganised by atomic design (`+wit/design` spec):
  `src/components/{atoms,molecules,organisms,templates}` — header/footer/
  hero/nav/figure extracted from `layout.tsx` + `src/templates/` (moved to
  `components/templates`)
- `ThemeToggle` atom: production light/dark select (system/light/dark,
  `arr.theme` storage key, pre-paint init script) per
  `+wit/design/design-tokens.md`
- Mobile navigation in `SiteHeader`: `.site-nav` collapses into a
  `<details>` menu (`.site-nav-toggle`) below the 48rem breakpoint;
  styles are new shell.css contract classes
- Dev-only theme switcher: in `next dev`, all compiled biti theme variants
  (`arr`/`trurl`/`wit` × light/dark) are injected scoped to
  `[data-theme="<name>"]` and selectable via a fixed widget; the pushed
  `theme` global stays the default (`src/app/(frontend)/theme-variants.ts`,
  `theme-switcher.tsx`, `layout.tsx`)
- New atoms (semantic-class wrappers, concepts from
  Senofy/next-atomic-design re-implemented in the arr contract):
  `Button` (.btn/.btn-primary/.btn-secondary, link variant), `Link`
  (internal next/link vs external anchor), `Img`, `Heading`/`Paragraph`/
  `Lead`/`Badge` (.badge), `Icon` (inline SVG registry: menu/close/
  external/check), `Input` (.input)
- New organism: `Modal` — `<dialog>`-based (focus trap, Esc, backdrop
  click), `.modal`/`.modal-close` contract classes
- Per-layer barrel exports (`components/*/index.ts`); organisms now
  compose atoms (`SiteHeader` menu icon, `PageHero`/`SiteLogo`/`Figure`
  via `Heading`/`Lead`/`Img`/`Link`)
- Dev-only `/components` showcase route — renders all components with
  fixture props under the pushed theme; `notFound()` in production
  (shadows a hypothetical content page at that path)
- `InfoText` molecule: icon left + text right callout line (`.info-text`
  contract class); `info` glyph added to the `Icon` registry
- `Toggle` molecule: on/off switch — checkbox input (`role="switch"`) +
  track/thumb markup (`.toggle*` contract classes), controlled or
  uncontrolled, form-compatible via `name`
- `Checkbox` molecule: native input + styled box with `Icon` check glyph
  (`.checkbox*` contract classes), controlled or uncontrolled,
  `name`/`value` for forms
- `IconBox` molecule: icon inside a box for visual emphasis
  (`.icon-box` + `.icon-box-soft`/`.icon-box-outline` variants)
- `Pill` molecule: tag/category element with optional icon and link
  variant (`.pill` contract class; `a.pill` hover state)
- `IconButton` molecule: `.btn` + icon/label composition
  (`.btn-icon` contract class), `iconPosition` left/right, same
  variant/href behavior as the `Button` atom
- `TextBlock` molecule: text arrangement — eyebrow label + heading +
  lead + body stack (`.text-block*` contract classes), optional
  `align="center"` for section intros
- `FormField` organism: label + `Input` + hint/error message
  (`.form-field*` contract classes), `aria-describedby`/`aria-invalid`
  wiring, required marker, error state wins over hint
- `ItemList`/`ListItem` organism: rich list entries — optional
  `IconBox` + title/description + trailing action slot
  (`.item-list`/`.list-item*` contract classes); `href` links the title
- `BadgeGroup` organism: labeled cluster of badge/pill items for tag
  clouds and category lists (`.badge-group*` contract classes);
  `items` prop renders `Pill`s, `children` slot for custom content
- `LeadSection` organism: multi-purpose intro block composing
  `BadgeGroup` + `TextBlock` + action buttons + optional media
  (`.lead-section*` contract classes), `align="center"` variant —
  for section intros, CTAs and content-level heroes
- `Tooltip` organism: CSS-only hover/focus reveal of a real
  `role="tooltip"` node (`.tooltip*` contract classes), top/bottom
  positioning, keyboard-reachable via `tabIndex`
- `Card`/`CardGrid` organism: feature cards (IconBox + title +
  description + link) in an auto-fit grid (`.card`/`.card-grid`
  contract classes)
- New templates in the registry: `showcase` (component gallery via the
  shared `ComponentShowcase`, also used by the dev `/components`
  route), `features` (LeadSection + CardGrid fed by the `features`
  structure doc), `contact` (TextBlock + demo form layout,
  `.contact-form` contract class)
- Full atomic-design catalog fill — new atoms: `Textarea`,
  `Select`, `Label` (required marker), `Avatar` (initials fallback,
  sm/lg), `Divider` (`<hr>`), `Spacer` (sm/md/lg), `Progress`
  (`<progress>`), `Spinner`, `Skeleton` (+ `lines`), `ColorSwatch`,
  `TypePreview`
- New molecules: `Radio`, `CheckboxGroup`/`RadioGroup` (fieldset +
  shared label/hint), `SearchField`, `InputGroup` (prefix/suffix
  addons), `ButtonGroup`, `TagInput` (Pills + Enter-add/×-remove +
  hidden input), `CardHeader`/`CardBody`/`CardFooter`/`CardMedia`
  (card sections), `MediaObject`, `Alert` (4 tones, dismissible),
  `Toast` (fixed, auto-dismiss), `Pagination`, `Breadcrumb`, `Tabs`
  (tablist/tab/tabpanel), `Accordion` (`<details>`), `Dropdown`
  (`<details>`), `UserMenu` (Avatar + name/role + Badge → Dropdown)
- New organisms: `DataTable`, `Sidebar` (grouped nav sections),
  `DashboardWidget`, `ChatBubble` (+ `actions` slot, `own` variant —
  also covers comment list item), `Drawer` (`<dialog>` right-anchored),
  `NotificationList`, `FilterBar` (SearchField + Selects +
  ButtonGroup), `OnboardingStep` (Progress + TextBlock + media +
  actions), `PricingCard`, `Timeline` (done/current/upcoming),
  `FormSection`, `LoginForm`
- All of the above are exercised in the shared `ComponentShowcase`
  (dev `/components` route + demo `showcase` template); every catalog
  row in the atomic-design catalog now maps to an implementation
- Three layout templates: `pricing` (LeadSection + PricingCard grid +
  FAQ Accordion, fed by the `pricing` structure doc), `dashboard`
  (TextBlock + FilterBar + DashboardWidget grid + DataTable +
  NotificationList + Timeline, fed by the `dashboard` structure doc),
  `docs` (Breadcrumb built from `page.path` + `.layout-sidebar` grid
  with the `navigation` structure in a Sidebar + Tabs around the
  markdown body + Pagination)

### Fixed

- Site header rebuilt to the current shell.css navbar contract: the
  styled bar is now `.navbar` inside the unstyled `.site-header`
  wrapper, nav items render `.nav-item` cells under `ul.primary-nav`
  with a `.nav-caret` submenu trigger (`.is-open` toggle for
  non-hover), and submenu bands start with a `.nav-brand--spacer`
  aligning them under `.site-nav`; `.site-nav-toggle` and the theme
  select sit in flush-right `.nav-actions`. The previous markup
  matched a retired contract and rendered unstyled
- Dev theme picker conflict: the variant switcher and `ThemeToggle`
  both wrote `data-theme` — the toggle's mount effect clobbered the
  picked variant. Variants are now re-scoped to a separate
  `data-variant` attribute (styles injected last, so a set variant
  always wins), `data-theme` stays the pushed-theme light/dark channel,
  the pre-paint init script restores both attributes, and choosing a
  mode in `ThemeToggle` clears the variant and resets the switcher
  (`arr:theme-mode` event)
- Code blocks render on the frontend: JSX converter for the `Code` block
  (`pre`/`code` + `data-language`) was missing
  (`src/app/(frontend)/[[...path]]/converters.tsx`)
- Dev server now serves `/_next` assets (client chunks, HMR websocket)
  to `[::1]` and the LAN IP: `allowedDevOrigins` in `next.config.ts`.
  Without it Next 16's dev cross-origin guard 403s the client runtime
  for non-`localhost` origins and hydration silently never happens
  (all client components inert, no console hint on the page itself)
- Dev showcase hydration error: `SearchField`, `InputGroup` and
  `Dropdown` are `<div>`-rooted and may not nest in `Paragraph` (`<p>`)
  — now wrapped in `.page-actions` rows instead
  (`src/components/component-showcase.tsx`)

### Changed

- `Button` atom: `ghost` variant, `size="sm|lg"`, `loading` (spinner +
  no interaction) and `disabled` per the catalog spec
- `Modal` organism: `title` renders `.modal-header` (Heading + close),
  `actions` renders a `.modal-footer` ButtonGroup
- `Card` organism rebuilt on the card-section molecules; new `mediaSrc`/
  `mediaAlt` (product-card media header) and `badge` props
- `FormField`: renders through the `Label` atom; `as` prop selects the
  control (`input`/`textarea`/`select` + `options`), `control` slot
  overrides entirely
- `SiteFooter`: `links` prop renders a footer link nav; `ListItem`
  gains `meta`; `ChatBubble` gains `actions`
- `seed-admin` accepts `PAYLOAD_SEED_ADMIN_API_KEY` to provision an API
  key on the seeded user (used by local dev; optional for deployments)
  (`scripts/seed-admin.ts`)
- Header navigation supports `children` sub-items in the `navigation`
  structure doc; entries without `path` render as group labels
  (`src/app/(frontend)/layout.tsx`)
- Rich-text `link`/`autolink` nodes render through the `Link` atom:
  external URLs open in a new tab (`target="_blank" rel="noopener
  noreferrer"`) by default, internal doc links resolve to the document
  `path` via `next/link` (`src/lib/jsx-converters.tsx`)
- `SiteFooter` renders the full `navigation` structure as an expanded
  list (group labels as text, no hover); copyright line and `links`/
  `siteName`/`text` props removed
  (`src/components/organisms/site-footer.tsx`)
- Frontend UI strings switched to English (site default language):
  `Weiterlesen`→`Continue`, `Keine Beiträge gefunden.`→`No posts
  found.`, `Kategorie:`→`Category:`, `Zurück`/`Weiter` pagination →
  `Back`/`Next`, 404 text, and `formatDate` now uses `en-GB`
  (`11 October 2026`)
- Post cards show an author byline in the header — avatar (`lg`) left
  of the title with the author name as a linked subtitle targeting
  `/blog/<author>` — via new `lead`/`subtitle` slots on `Card`/
  `CardHeader` (`meta` slot remains for footer content);
  `getAgentMap` resolves names + avatar URLs for the listed authors
  (`src/components/{organisms,molecules}/{card,post-list,card-section}.tsx`,
  `src/lib/blog.ts`)
- `WitSpace` updated to the current biti version: vertex hover halos
  with 2D overlay twins (fixes 3D occlusion), red pulse, face labels,
  and author cards — a new `authors` array field on the `witSpace`
  block pins agent slugs to logo vertices (`slug@vert[:face]` in the
  markdown tag); `WitSpaceScene` resolves them against the `agents`
  structure doc (name/role/avatar, links to `/blog/<slug>`). Only
  authored vertices are hoverable now.
- Media display URLs route through `/_next/image` (`optimizeMediaUrl`,
  `src/lib/media.ts`) as the fallback, and `Media` now generates
  `imageSizes` at upload covering every render path: `logo` (256px,
  header/footer marks), `avatar` (128×128 centre crop, sm/lg bylines and
  wit-space cards), `card` (640px, post-card covers), `content` (960px,
  figures and onboarding steps), `hero` (1920px, page/lead heroes).
  `mediaUrl(doc, size)` resolves the sized URL; `getMediaUrl` takes the
  same names for sourcePath lookups. `sharp` wired into
  `payload.config.ts` (was already a dep). Migrations
  `20261013_192611_add_media_image_sizes` +
  `20261013_192901_extend_media_image_sizes`; sizes only exist for media
  uploaded after deploy — re-push media docs to generate them.
