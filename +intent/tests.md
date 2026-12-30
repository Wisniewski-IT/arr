# Tests and acceptance criteria — `arr`

*Format per `+wit/development/tests.md`. Criteria are numbered `A01`, `A02`, ... and never renumbered.*

## Commands

```text
test:   npm run test:int && npm run test:e2e  (needs PostgreSQL; docker compose up)
        ./scripts/test-image.sh               (builds + boots the production image)
lint:   npm run lint && npx markdownlint-cli2 "**/*.md"
types:  npx payload generate:types && npx tsc
```

## Acceptance criteria

### A01 Repository structure

- `README.md`, `AGENTS.md`, `+team/+tasks/README.md`, `+team/+tasks/backlog.md`, `+intent/{intent,tests}.md`, `knowledge/{README,decisions}.md`, `structure/README.md`, `.gitignore`, `.markdownlint-cli2.jsonc`, `.env.example` and `skills-lock.json` exist; `python scripts/check-repo-structure.py . --skills-check` reports `structure ok`.
- The branches and submodules required by `+wit/common/conventions/repo-setup.md` exist.

### A02 Content sync contract

- `POST /api/pages?draft=true` with `markdownRaw` produces a draft whose
  `content` is Lexical JSON (markdown converted server-side).
- `## Title {#some-id}` in `markdownRaw` produces a heading node with an
  `id` key and the suffix stripped from its text; the frontend renders it
  as the element `id` (fragment links). Headings without `{#id}` get none.
- `[t](u){target="_blank|_self|_parent|_top"}` stamps `fields.target` on
  the link node and strips the markup; the frontend uses it over the
  URL-based target rule (D08). Invalid values stay literal.
- `[t](u){preview}` stamps `fields.preview: true` and `{preview="…"}` the
  literal string; the frontend renders the link inside a `RichTooltip`,
  resolving `true` server-side from the linked page/post (`#fragment` →
  the `{#anchor}` heading's section, else meta description/excerpt).
  Malformed values (`{preview=}`) stay literal.
- Re-sync of an unchanged `sourcePath` is a no-op; `sourcePath` is unique.
- `POST /api/media` deduplicates on `sourceHash`; `![media:<id>]()` in markdown
  becomes a Lexical upload node.
- `PATCH /api/globals/theme` accepts `cssLight`/`cssDark` for `editor` and
  `content-bot` users.

### A03 Publish gate (D04)

- `content-bot` cannot set `_status: 'published'` and cannot delete documents;
  anonymous writes are denied.
- An `editor` can publish via the admin UI.

### A04 Frontend

- `GET /` renders the published page whose `path` is `/`; unknown routes 404.
- The instance's `theme` CSS vars appear in `<head>`; components style
  exclusively via `var(--…)`.

### A05 Deployment contract

- `GET /api/health` returns 200; image runs as UID/GID 1000; the entrypoint
  runs `payload migrate`; `seed-admin.js` is idempotent (`test-image.sh`).

### A06 Responsive media derivatives (spec `+wit/specs/arr/images/`)

- Media documents deduplicate uploaded image identity by `sourceHash`
  (sha256) within their `sourceRepo` scope and retain `sourcePath` /
  `sourceRepo` provenance.
- No context-named `Media.upload.imageSizes` variants (`logo`, `avatar`,
  `card`, `content`, `hero`) are generated or consumed; migration
  `20261219_130000_remove_legacy_media_image_sizes` removes their columns,
  metadata and derivative files.
- Rendered raster images resolve through the central responsive media
  contract and `/image` derivative gateway: truthful pre-generated
  width-ladder derivatives for fluid static raster, density descriptors for
  fixed raster, animation-preserving derivatives for animated raster,
  alpha-capable fallbacks and exact natural-width/no-upscale candidate
  semantics.
- Vector and non-HTML representations use stable original resources where
  the images spec requires them; original-only use is an explicit
  representation decision, not a missing semantic variant.
- Adding or changing a display context means extending the central context
  contract and its tests, not adding an `imageSizes` entry.

### A07 Consent gating (D12)

- With no gated service configured (no `tracking.google`): no consent
  banner, no `cc_cookie`, no third-party script in the SSR HTML.
- With `tracking.google` set and no prior consent: no gtag.js tag or
  request to `googletagmanager.com` is emitted.
- Accepting `analytics` in the banner injects gtag without reload; a
  fresh page load serves it directly (SSR reads `cc_cookie`).
- "Cookie-Einstellungen" in the footer reopens the preferences modal;
  deselecting `analytics` reloads the page and the tag cookies are gone.
- Banner renders the bundled German texts; the modal passes WCAG 2.2
  spot checks (focus trap, keyboard operability, contrast in light and
  dark theme).

### A08 Preview-confirm flow (spec `+wit/specs/arr/preview-confirm/`)

- An `editor` session sees the draft banner on any page/post whose latest
  version is a draft; publishing there promotes only that document — the
  next anonymous request serves the new published version with no banner.
- `/review` lists exactly the docs whose latest version is a draft across
  `pages`, `posts` and `structures`; publishing removes the entry.
- `POST` to the publish route without a session returns 401/403; with a
  `content-bot` key 403; anonymous page HTML contains no review markup.
- After confirming a document from the review flow the next pending
  document (or `/review` when none remain) is reached; outside that flow
  the published page itself is shown.
- A frontend publish fires the same `afterChange` effects as an admin
  publish (sitemap resubmit when `GSC_*` is configured).

### A09 Docs site served (spec `+wit/specs/arr/docusaurus/`)

- Anonymous `GET /docs/` returns the documentation site (HTTP 200) on a
  running instance; no authentication or session is required.

### A10 Docs content areas (spec `+wit/specs/arr/docusaurus/`)

- The docs site has four areas with seed content: editor docs (publish and
  `/review` flow, roles), design docs (tokens, theming, components and page
  templates), developer/operator docs (setup, architecture, content-sync
  contract, deployment), and a blog with at least one post.
- The `/docs/` landing page refers to the Design documentation and lists the
  entry points in menu order: Editor, Design, Developer, Blog.

### A11 Docs search (spec `+wit/specs/arr/docusaurus/`)

- Searching a term that appears in a document returns that document with a
  working link; during browsing and searching no request leaves the
  instance (search index and all assets are self-hosted).

### A12 Docs i18n (spec `+wit/specs/arr/docusaurus/`)

- The site is available in English (default at `/docs/`) and German
  (`/docs/de/`); a page without a German translation falls back to English.

### A13 Docs versioning (spec `+wit/specs/arr/docusaurus/`)

- With at least one released docs version, the version selector lists every
  released version plus "Next"; a selected version shows only that
  snapshot's docs.

### A14 Docs quality gate (spec `+wit/specs/arr/docusaurus/`)

- A Vale style violation in an English doc source or a doc source that
  fails to build makes the CI docs check fail; a broken internal link fails
  the build (`onBrokenLinks`).

### A15 Docs-in-image version parity (spec `+wit/specs/arr/docusaurus/`)

- The `/docs` content of a deployed image corresponds to the repository
  state at that image's tag — docs are built inside the image build.

### A16 Docs theme (spec `+wit/specs/arr/docusaurus/`)

- The docs theme renders biti token branding in light and dark mode — no
  unbranded default values.

### A17 Plugin builds and boots (spec `+wit/specs/arr/plugin-template/`)

- `npm run build` succeeds with `pluginTemplate` registered in
  `plugins[]`; a booted instance answers `/api/health` and serves existing
  routes unchanged.

### A18 Plugin enabled flag (spec `+wit/specs/arr/plugin-template/`)

- With `enabled: false` the factory returns the incoming config
  unmodified; with `enabled: true` every incoming config key is preserved
  and a pre-existing `onInit` is invoked before the plugin's init code.

### A19 Plugin schema no-diff (spec `+wit/specs/arr/plugin-template/`)

- `payload generate:types` output and the collection schema are identical
  to the pre-plugin baseline — no additional collections, globals, fields,
  endpoints or migrations.

### A20 Plugin skeleton completeness (spec `+wit/specs/arr/plugin-template/`)

- The module under `src/plugins/plugin-template/` demonstrates all
  documented extension points (options typing, collection/global/hook
  extension, `onInit` chaining) such that copying it into a second plugin
  requires only renaming and registering.

### A21 Plugin changelog entry (spec `+wit/specs/arr/plugin-template/`)

- The merged change includes an `Unreleased` entry in `CHANGELOG.md`.

### A22 Job push contract (spec `+wit/specs/arr/jobs/`)

- A job pushed to `/api/jobs` is stored with `sourcePath` as upsert key and
  a unique `path`; a second push with the same `sourcePath` updates the
  same document; drafts are invisible to anonymous reads and appear after
  publish. (SC-001, SC-006)

### A23 Job list and filters (spec `+wit/specs/arr/jobs/`)

- The list route renders every published job with title, employment type,
  location and date; `q` plus the `category`/`employmentType`/`location`
  filters each narrow the result set; an empty result renders a defined
  empty state. (SC-002)

### A24 Job detail and JSON-LD (spec `+wit/specs/arr/jobs/`)

- A published job resolves at its `path` and renders every populated
  section; a draft route answers 404 anonymously; the page embeds
  schema.org `JobPosting` JSON-LD containing all populated fields and no
  empty keys. (SC-003)

### A25 Apply endpoint (spec `+wit/specs/arr/jobs/`)

- A valid multipart submission stores one application linked to the job,
  one attachment, and triggers one `payload.email` call to the job
  recipient; a filled honeypot stores nothing and returns success; missing
  fields or disallowed file types are rejected; a missing email adapter
  does not fail the request. (SC-004)

### A26 Repository verification (spec `+wit/specs/arr/jobs/`)

- `npm run build`, `npm run lint`, `generate:types` and the full
  `test:int` suite pass; `./scripts/test-vhost.sh` including the image
  smoke test is green. (SC-005)

### A27 Jobs lifecycle parity (spec `+wit/specs/arr/jobs/`)

- `jobs` behaves like posts for the pipeline: upsert on `sourcePath`,
  draft→publish lifecycle, sitemap-resubmit and preview hooks wired.
  (SC-006)

### A28 Blog tag filter

- `/blog` and `/<lang>/blog` without a `tags` query render all published
  posts, including `daily`/`diary`/`update` posts, with every tag pill
  inactive.
- `?tags=a,b` renders only posts carrying at least one selected term in
  `tags` or `categories`; the selected pills are active and pagination
  keeps the `tags` query.
- Filter pills list tag and category slugs together; a slug used as both
  renders once, and selecting it matches posts using it in either field.
- The first filter row shows as many tag pills as fit in the available
  width. When the next pill would wrap, it is omitted from the row and a
  `+` pill is rendered instead; opening `+` reveals the remaining pills.

### A30 Admin deployed version

- `/admin` renders `ARR v<package.json version>` in the bottom-left nav
  controls, immediately before the logout link.

### A29 Preview word diff

- An editor previewing a draft page, post or job sees word-level changes since
  the last published version inline: added words use insertion markup, removed
  words use deletion markup, and unchanged words/punctuation render unmarked.
  The diff applies only when a previous published version exists — a draft of
  never-published content renders without any diff markup.
- Removed entries render collapsed as a `[ - ]` marker on the red diff
  background; a click expands the full removed text and a further click
  collapses it again.
- A draft identical to its published version, a published document, and
  anonymous page HTML contain no diff markup.

### A31 Card organism (spec `+wit/specs/common/ux/ui/components/organisms/card/`)

- Each card renders its sections in a fixed order (badge, media, header,
  body, footer); missing fields omit their section without gaps; a
  title-only card is valid.
- The footer shows meta (and the badge for featured cards) and stays
  pinned to the card's bottom edge; there is no dedicated continue/read-
  more link — the body text ends with a continue icon.
- `CardGrid` renders items in order under `.card-grid` plus the consumer
  class; all styling comes from `.card*` contract classes and theme
  tokens.
- Headline, body and media each link to the content in the same tab;
  card links are not underlined and the title keeps text color; link
  text is descriptive (title, alt text, excerpt).
- Each card carries `aria-labelledby` referencing its title; every card
  link has a visible keyboard focus style mirroring hover; tags/filters
  are separate controls outside the card link.

### A32 PostList organism (spec `+wit/specs/common/ux/ui/components/organisms/post-list/`)

- Each post renders as one card in input order; column layouts 1, 2 and 3
  are supported via `.post-list-cols-N` and default to 2 columns.
- Every card shows the same anatomy; excerpts clamp to about the same
  line count regardless of excerpt length.
- Optional fields degrade: no cover → no media, no excerpt → meta
  description → omitted, no author → no byline, unknown author → slug.
- The byline's avatar and name link to the author archive; the card links
  to the post path.
- One featured post renders at the top in the featured layout without
  duplicating in the list; the featured post is the one tagged
  `featured`, falling back to the newest post.
- The index contains only the featured post, filter pills, dated cards
  and plain pagination — no banners, promos or sticky elements.
- On mobile the most relevant content renders first and images do not
  dominate the viewport.
- Cards use the shared `.card` contract classes — a theme change restyles
  the list without code changes.

### A33 HTTP cache contract (spec `+wit/specs/arr/caching/`)

- Every row of the spec's contract table holds on the production image, asserted
  by the CI header-matrix test (`scripts/test-image.sh` host or vitest):
  public pages `Cache-Control` per rendering strategy, media fingerprinted URLs
  immutable / transitional 1h revalidating, feeds and sitemap per their classes,
  preview/review/publish/admin never cached, `_next/static` `immutable`. (A-SC-002)
- Publishing a document makes the change visible on the affected document page,
  indexes, feeds and sitemap within 5 minutes (sitemap 1h) — demonstrably
  without a restart. (A-SC-001)
- Conditional `GET` with a matching validator on media/feed routes answers `304`
  without body bytes; validators change exactly when content changes. (A-SC-004)
- Requests with admin session or draft cookies never receive shared-cacheable or
  stale responses; `Set-Cookie` never appears on cacheable responses. (A-SC-003)
- arr adds no application-level `Vary`; framework RSC variance is documented. (A-NFR-001)
- Legacy media URLs without fingerprint keep serving the current file content. (A-FR-007)

### A34 Webapp performance budgets (spec `+wit/specs/arr/webapp/`)

- Route types stay within round-trip budgets on a cache-miss render at reference
  production volume ×10: document page 6, blog index 8, homepage 1, feed 4,
  sitemap 10 — measured by the instrumented helpers in CI. (A-SC-001, A-SC-004)
- No request-serving code path uses unpaginated full-collection scans
  (`pagination: false` equivalents); the CI static gate fails on new occurrences
  and on serial per-item awaits in converters. (A-SC-002)
- Derived data (collectionLangs, tag rankings, alternates, agent profiles, link
  previews) is not recomputed per request; a publish event is the only trigger
  that refreshes it. (A-SC-003)
- Conditional `GET` answers `304` without a full render — validator derivation
  cost is demonstrably below full-render cost. (A-SC-005)
- Initial client JS for document/blog routes ≤ 200 KB compressed; reveal.js and
  mermaid load on demand only — missing their CSS on non-presentation pages is
  fixed. (A-SC-006)

### A35 Docs main-site return

- The docs navbar shows a chevron-left control immediately before the ARR logo;
  it links to the instance root `/` with a localized accessible label, while
  the ARR logo itself keeps linking to the docs landing page.

### A36 Secret scanning

- `bash scripts/scan-secrets.sh history` scans the full arr git history with
  the pinned, checksum-verified Betterleaks release and exits nonzero on any
  unignored finding.
- The arr pre-commit hook scans the staged diff; `bash scripts/install-hooks.sh`
  installs it without overwriting a non-WIT-managed hook.
- The GitHub `secret-scan` workflow runs on every push; independently, the
  image job in `build.yml` depends on the build workflow's `secret-scan` job.
- `.betterleaksignore` contains only reviewed commit-specific fingerprints;
  raw scan reports are not committed.

### A37 Vulnerability and misconfiguration scanning

- `bash scripts/trivy.sh version` resolves to the pinned, checksum-verified
  Trivy release on Linux, macOS and Windows x64; telemetry is disabled for
  every invocation.
- A filesystem scan with scanners `vuln,misconfig`, severities `HIGH,CRITICAL`
  and `--ignore-unfixed` exits nonzero on any unignored finding; the GitHub
  filesystem-scan workflow runs for scan-relevant dependency, container,
  configuration and scanner changes and on a schedule.
- `bash scripts/trivy-fs-scan.sh` is the canonical local and CI filesystem-scan
  command; arr-specific generated-output skip entries live in `.trivy-skip-dirs`.
- Before the existing multi-arch publish step, the image workflow builds a
  local `linux/amd64` image and scans it with the same enforcement settings;
  a finding prevents publication.
- `.trivyignore` contains only reviewed exceptions with a reason comment and
  an `exp:` expiry date; raw scan reports are not committed.

### A38 TableOfContents molecule

- `TableOfContents` renders an `aside` containing a navigation landmark whose
  accessible name and visible heading use the configurable title (default
  "On this page"); entries render as fragment links in input order.
- Level-3 entries carry the nested contract class; the initially active entry
  carries `aria-current="location"`, scrolling updates it client-side through
  the component's intersection observer, and clicking marks the clicked entry
  current immediately.
- The optional back-to-top control renders as a button with the circular
  upward-arrow affordance, is hidden before one viewport of scrolling and
  scrolls to the top with reduced-motion users receiving instant scrolling.
- An empty item list renders nothing; all visual styling uses `.toc*`
  contract classes and theme tokens.
- Styleguide sections render the molecule as a left-side rail listing the
  token groups or component showcase sections on the page; every entry
  targets a matching generated anchor.

### A39 Responsive image delivery (spec `+wit/specs/arr/images/`)

- arr satisfies every applicable `RIMG-SC-001` through `RIMG-SC-013` for the image contexts owned by the spec, using the arr-bound context inventory, width ladder, reference matrix and budgets; Docusaurus static-site images remain verified under their owning spec. (A-SC-001)
- Every arr-controlled raster image context in the inventory is implemented through the central responsive media contract according to its documented fluid/fixed classification, while non-raster, non-HTML, unsupported-input and explicitly separately owned contexts are traceably classified. (A-SC-002)
- For each fluid context and reference-matrix point, browser-selectable candidates cover the rendered physical width without upscaling for sufficiently wide sources; narrower sources instead expose their natural-width maximum without upscaling, and the selected candidate respects the approved ladder. (A-SC-003)
- Every context group meets its provisional transfer budget at every reference-matrix point. (A-SC-004)
- Raster fixtures preserve aspect ratio, orientation, alpha transparency and documented animation behavior. (A-SC-005)
- Existing representative pages continue to render during migration; legacy semantic variants are removed only after dependent callers migrate. (A-SC-006)
- Runtime cold/warm measurements are recorded and either confirm the balanced envelope or trigger the pre-generation contingency; final backend and A06 amendment are recorded. (A-SC-007)
- RSS enclosures, JSON-LD logo references and favicon metadata resolve to reachable original representations with metadata matching the exact resource. (A-SC-008)
- Subsequent anonymous arr responses do not expose draft-only media, including after a formerly public image is unpublished or deleted, while authorized preview users can preview draft-referenced media and responsive descriptors remain equivalent. (A-SC-009)
- External image input is rejected in Markdown, raw HTML, complete `<picture>` input and supported non-`img` embedded transports; raw HTML is sanitized; arr-managed raw/slide `img` images and fallback images extracted from supported complete `<picture>` input render through the arr responsive contract where an equivalent contract exists, while first-phase non-`img` transports resolve only to originals. (A-SC-010)
- No additional CLS is introduced for intrinsic-dimension images in the reference scenarios. (A-SC-011)
- Optimizer/media cache behavior remains compatible with the caching spec's transitional and fingerprinted-media contracts; image originals and derivatives carry `Cache-Control: no-store` while their media are not published-visible. (A-SC-012)
- Fixed-width runtime derivatives are served behind TLS-terminating reverse proxies; the internal optimizer call does not depend on the externally visible request host or scheme.

### A40 Responsive markup validity (spec `+wit/specs/arr/images/`; RIMG-SC-001)

- Automated markup inspection finds no invalid fluid responsive image: every such image has fallback `src`, `sizes`, unique width descriptors and descriptor/natural-width agreement.

### A41 Responsive sizes geometry (spec `+wit/specs/arr/images/`; RIMG-SC-002)

- At every arr reference-matrix viewport, measured rendered image width, including documented scaled-visual targets, matches the documented `sizes` contract within 5%.

### A42 Responsive candidate correctness (spec `+wit/specs/arr/images/`; RIMG-SC-003)

- Candidate generation and selection tests show no upscaling, no duplicate width descriptors and no mixed aspect ratios within any width source set.

### A43 Responsive ladder and transfer budgets (spec `+wit/specs/arr/images/`; RIMG-SC-004)

- Network traces at the arr reference matrix show selected candidates from the approved width ladder and transfer weights within the arr context budgets.

### A44 Fixed raster density descriptors (spec `+wit/specs/arr/images/`; RIMG-SC-005)

- Fixed raster images use their documented density mechanism and do not use viewport-width descriptors.

### A45 Responsive format and fallback compatibility (spec `+wit/specs/arr/images/`; RIMG-SC-006)

- A client not accepting the modern format receives a decodable fallback representation; a client ignoring `srcset` receives fallback `src` with documented 1x width coverage.

### A46 Image semantic preservation (spec `+wit/specs/arr/images/`; RIMG-SC-007)

- Multi-frame sources retain animation and alpha-channel sources retain transparency, or intentional removal is documented in the arr contract.

### A47 Runtime derivative reuse (spec `+wit/specs/arr/images/`; RIMG-SC-008)

- A repeated runtime-generated variant within its cache/storage lifetime is served from cache/stored output without repeating the full transformation.

### A48 Derivative cacheability (spec `+wit/specs/arr/images/`; RIMG-SC-009)

- Every tested derivative response carries the cacheability behavior assigned by the arr caching contract.

### A49 Derivative invalidation (spec `+wit/specs/arr/images/`; RIMG-SC-010)

- A replaced source does not serve a stale derivative beyond the documented staleness budget.

### A50 Controlled transformation failure (spec `+wit/specs/arr/images/`; RIMG-SC-011)

- A forced transformation failure produces the documented controlled error or fallback representation without preventing the surrounding document from rendering.

### A51 Image layout stability (spec `+wit/specs/arr/images/`; RIMG-SC-012)

- A throttled reference page load shows no image-caused layout shift beyond the arr CLS threshold.

### A52 Responsive proof environment (spec `+wit/specs/arr/images/`; RIMG-SC-013)

- The mechanism is demonstrated end-to-end in arr for at least one full-bleed hero, one constrained content image and one column-dependent card image.

### A53 Images spec applicability (spec `+wit/specs/arr/images/`; A-SC-001)

- arr satisfies every applicable `RIMG-SC-001` through `RIMG-SC-013` for image contexts owned by `arr/images`; Docusaurus static-site images remain owned by `arr/docusaurus`.

### A54 Responsive context coverage (spec `+wit/specs/arr/images/`; A-SC-002)

- Every arr-controlled raster image context in the inventory is implemented through the central responsive media contract according to its fluid/fixed classification; non-raster, non-HTML, unsupported-input and separately owned contexts are traceably classified.

### A55 Fluid candidate coverage (spec `+wit/specs/arr/images/`; A-SC-003)

- For each fluid context and reference-matrix point, browser-selectable candidates cover the rendered physical width without upscaling for sufficiently wide sources; narrower sources expose their natural-width maximum without upscaling and selected candidates respect the approved ladder.

### A56 Image transfer budgets (spec `+wit/specs/arr/images/`; A-SC-004)

- Every context group meets its provisional transfer budget at every reference-matrix point.

### A57 Raster fixture preservation (spec `+wit/specs/arr/images/`; A-SC-005)

- Raster fixtures preserve aspect ratio, orientation, alpha transparency and documented animation behavior.

### A58 Image migration compatibility (spec `+wit/specs/arr/images/`; A-SC-006)

- Existing representative pages continue to render during migration; legacy semantic variants are removed only after dependent callers migrate.

### A59 Image backend decision (spec `+wit/specs/arr/images/`; A-SC-007)

- Runtime cold/warm measurements are recorded and either confirm the balanced envelope or trigger the pre-generation contingency; the final backend and A06 amendment are recorded.

### A60 Original image representations (spec `+wit/specs/arr/images/`; A-SC-008)

- RSS enclosures, JSON-LD logo references and favicon metadata resolve to reachable original representations with metadata matching the exact resource.

### A61 Draft media access parity (spec `+wit/specs/arr/images/`; A-SC-009)

- Subsequent anonymous arr responses do not expose draft-only media, including after a formerly public image is unpublished or deleted; authorized preview users can preview draft-referenced media and responsive descriptors remain equivalent.

### A62 Raw and embedded image input boundary (spec `+wit/specs/arr/images/`; A-SC-010)

- External image input is rejected in Markdown, raw HTML, complete `<picture>` input and supported non-`img` embedded transports; raw HTML is sanitized; arr-managed raw/slide `img` images and extracted `<picture>` fallback images render through the arr responsive contract where an equivalent contract exists, while first-phase non-`img` transports resolve only to originals.

### A63 Image CLS (spec `+wit/specs/arr/images/`; A-SC-011)

- No additional CLS is introduced for intrinsic-dimension images in the reference scenarios.

### A64 Image cache compatibility (spec `+wit/specs/arr/images/`; A-SC-012)

- Optimizer/media cache behavior remains compatible with the caching spec's transitional and fingerprinted-media contracts; image originals and derivatives carry `Cache-Control: no-store` while their media are not published-visible.

### A65 Sticky shrinking navbar (spec `+wit/specs/arr/arr/`; FR-015)

- The site header remains visible at the top of the viewport while scrolling and returns to its full size at the top of the page.
- In the scrolled sticky state, primary navigation items and submenu-band items share the same reduced token-driven height, and the brand image visually scales to its reduced token-driven height while keeping its full-state layout width.
- Primary navigation items and utility actions do not move horizontally when the brand compacts or expands.
- The state change uses the shell.css contract values (navigation items 56px → 40px, brand image visually 40px → 32px) and is removed again at scroll top.

### A66 Publish merge-marker gate (spec `+wit/specs/arr/arr/`; FR-016)

- `make preflight SITE=<site>` scans every non-binary file in the selected content repository plus the biti resolver, `tokens/src` inputs and shared shell CSS for unresolved git conflict markers at column zero.
- A marker produces file/line output and a nonzero exit before token, theme, site or sync writes; clean inputs report `preflight: ok`.

### A67 Orientation art direction (spec `+wit/specs/arr/images/`; A-SC-013)

- Landscape raster originals pre-generate attention-cropped portrait derivative sets (aspect 4:5), portrait originals landscape sets (aspect 3:2); square originals are exempt; `/image` serves them through the documented `crop` parameter with the same visibility, cache and no-upscale semantics.
- At portrait and landscape viewport orientations, fluid image contexts select the matching counter-orientation crop candidate when one exists and the fallback otherwise; candidates remain non-upscaled inside the documented width ladder.

### A68 Authored art-directed `<source media>` variants (spec `+wit/specs/arr/images/`; A-SC-014)

- A validated authored `<source media>` variant in complete `<picture>` input overrides the automatic crop at its media condition in browser measurement; malformed conditions, `type` attributes, descriptor srcsets, external references and unusable variants are rejected with actionable validation errors.
- Media referenced only inside retained `<source>` variants count in the visibility projection and deletion protection exactly like fallback-image references.

### A69 Navbar submenu pointer modality (spec `+wit/specs/arr/arr/`; FR-017)

- After mouse hover or a mouse click opens a submenu, moving the pointer anywhere inside the parent item or its band keeps it open; leaving the whole item hides it even while the caret retains mouse focus.
- Non-mouse pointer leaves do not auto-close a toggled submenu.
- Keyboard-visible focus inside the parent item keeps the band available when the mouse leaves.

### A70 ThemeToggle atom (spec `+wit/specs/common/ux/ui/components/atoms/theme-toggle/`)

- With no stored `arr.theme` preset and a dark `prefers-color-scheme`, the hydrated control reports a system-derived dark state and the first activation applies and persists explicit light mode. (SC-001)
- With no stored `arr.theme` preset and a light `prefers-color-scheme`, the hydrated control reports a system-derived light state and the first activation applies and persists explicit dark mode. (SC-002)
- A valid explicit `arr.theme` preset initializes regardless of system preference, and activation applies/persists its opposite; an invalid stored value is treated as absent. (SC-003)
- Repeated activations alternate only between explicit light and dark states; the rendered control exposes no system target and never persists a system sentinel. (SC-004)
- The default control is an icon button whose decorative icons are hidden from assistive technology and whose accessible name states the target action, current mode and system/preset source. (SC-005)
- Server-rendered markup is disabled until hydration and cannot change the mode before interactivity; after hydration activation applies immediately without reload, while the pre-paint theme script preserves the no-flash initial mode. (SC-006)

### A71 Chat abuse limiting

- Valid `POST /api/chat` messages are limited to 20 per fixed one-hour window
  for the same client IP and `sessionId`; the 21st returns 429 before upstream
  forwarding.
- Valid messages are also limited to 100 per fixed one-hour window for the
  same client IP when `sessionId` rotates; the 101st returns 429 before
  upstream forwarding.
- The client IP is selected from the rightmost `x-forwarded-for` entry, and
  distinct rightmost IPs are bucketed independently.

### A72 Visitor chat widget (spec `+wit/specs/arr/chat/`)

- The closed widget renders only the accessible open control; first opening
  renders the AI disclosure as the first message before any visitor-authored
  content, followed by the optional greeting when configured. (SC-007)
- A submitted message is echoed immediately, the input clears, the send
  control locks while the request is in flight and a successful reply is
  appended as an assistant message. (SC-007)
- Transport failures and error-status responses surface a generic failure
  message containing no technical details. (SC-004)
- The opaque session id persists in `localStorage` under `arr.chat.session`
  and is identical across messages; no fetch occurs before the first
  visitor message. (SC-002)

### A73 Chat proxy contract (spec `+wit/specs/arr/chat/`)

- Valid requests forward to `CHAT_WEBHOOK_URL` as JSON POST with
  `action: 'sendMessage'`, `sessionId`, `chatInput` and accepted metadata;
  `CHAT_WEBHOOK_SECRET` goes only into the upstream Bearer header. (SC-002)
- `metadata` is forwarded only when its serialized representation is within
  2048 UTF-8 bytes; oversized, null or non-object metadata is omitted
  without rejecting the message. (SC-003)
- At most five upstream requests run concurrently; the sixth valid parallel
  request returns 429 before upstream access. (SC-006)
- Upstream non-2xx, empty replies, network errors and timeouts map to a
  generic 502 with no upstream internals in the response body. (SC-004)
- Hourly rate buckets reset after the fixed one-hour window. (SC-005)

## Not tested

- REST-level publish denial by the bot key — covered by the `beforeChange`
  guard; verify once against the live instance (field-level `_status` access
  remains the documented alternative).
