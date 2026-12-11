# Intent: `arr`

## Purpose

`arr` is the application repository for WIT Payload websites: a Payload CMS
3.x application on Next.js, built into a site-agnostic Docker image,
published to GHCR, and deployed per instance by `wit.docker_apps`. It
supersedes `github.com/ManfredWisniewski/docker-payload` as the app-code
repository.

Governing design document:
`+wit/development/plans/payload/2026-09-29_plan-payload-website.md`. Deployment
requirements: `wit.docker_apps/+intent/app-payload.md`.

State:

- the application, production image, content-sync contract, frontend, docs
  site, review flow, blog surface, styleguide and jobs plugin are implemented
  in this repository;
- content lives in the content repositories (`obs-seo-witconsult` and related
  site vaults), including `.arrcontent.yml` mapping files;
- design tokens, theme CSS, fonts and shared design assets live in the `biti`
  repository family and are consumed here through the `biti` submodule;
- content/theme synchronization is implemented in the `wit_pytools` submodule
  as `payloadtools`;
- deployment is owned by `wit.docker_apps` and the target instance
  configuration.

Why: one site-agnostic image serves multiple instances. Per-site styling is
data (the `theme` global), content is data (collections synchronized through
the REST API), and site structure is data (the `structures` collection). The
image carries schema, hooks, access rules, renderers, shared plugins and the
deployment contract. The Payload database is a derived read model, never a
source of truth.

## Concepts

- **`pages` and `posts` collections**: title, slug, unique path, markdown
  source, Lexical content, source identity, template selection, SEO metadata
  and optional `noindex`; drafts enabled. Posts additionally carry excerpt,
  publication date, author, categories, tags and cover image.
- **Markdown → Lexical**: server-side hooks convert `markdownRaw` into
  `content`; clients send markdown and media references, not Lexical JSON.
  Explicit heading anchors, link-target overrides and rich-link previews use
  the kramdown/Pandoc-style attribute syntax recorded in D08/D09.
- **`media` collection**: uploaded binary assets with alt/caption metadata,
  `sourceHash` deduplication, source identity and named image-size variants
  for display contexts.
- **`structures` collection**: generic YAML-backed site-layout documents such
  as navigation, keyed by filename stem and synchronized as drafts.
- **`theme` global**: site identity, language, logo/favicon references,
  light/dark CSS, analytics ids and consent configuration; updated through
  the Payload global API from site configuration and token builds.
- **Users and roles**: API-key authentication plus `editor` and
  `content-bot` roles. External content arrives as draft; publishing is a
  human/editor action.
- **Review and preview**: editors can inspect drafts in the frontend preview
  flow, review pending pages/posts/structures at `/review`, and publish
  individual documents from that flow.
- **Frontend templates**: `pages.template` and `posts.template` select
  code-implemented renderers; template names are data, implementations are
  image code.
- **Jobs plugin**: optional application-side job postings, applications and
  attachments, shipped as a reusable plugin in the image.
- **Documentation surface**: a Docusaurus docs site is built into the image
  and served at `/docs/`; the styleguide surface documents the active theme
  and components.

## Scope

- In scope: Payload collections/globals/hooks/access rules, the Next.js
  frontend, markdown rendering extensions, blog/archive/feed/SEO behavior,
  preview/review/publish flow, styleguide, docs-in-image integration,
  jobs/plugin infrastructure, Dockerfile, image tests and GHCR publishing.
- Out of scope: authored site content and `.arrcontent.yml` (content
  repositories), token/design authoring (`biti`), the sync CLI implementation
  (`wit_pytools/payloadtools`), Ansible deployment (`wit.docker_apps`), and
  customer/instance secrets.

## Software projects

### Configuration

- `DATABASE_URI` is the canonical PostgreSQL variable; `DATABASE_URL` remains
  a fallback for older deployments.
- `PAYLOAD_SECRET`, database credentials, SMTP, seed-admin values,
  `PREVIEW_SECRET`, Search Console credentials and job-application recipients
  are deployment configuration and never repository content.
- Local development may use Docker Compose or the native `scripts/dev.ps1`
  path; development auto-login is opt-in through `PAYLOAD_DEV_AUTOLOGIN=1`
  and must never be enabled for production images.

### Main workflows

- Human-led application development currently lands directly on `main`
  (D15); automated versioning and image builds run there. Agent contributions
  use the shared WIT integration flow when they are active.
- Content change → `payloadtools sync` → draft documents through the REST
  API → editor review → publish.
- Theme/site configuration change → `biti` token build or site configuration
  update → `payloadtools theme` / `payloadtools site` → `theme` global update.
- Code change → `main` push → version bump/tag → GitHub Actions image build
  → GHCR → image tag/digest pinned in deployment configuration → Ansible
  redeploy.
- Design iteration → local or dev-vhost instance → styleguide and draft
  preview; publishing remains the only live-content gate.

### Data and file formats

- `sourcePath` and `sourceRepo` identify the owning content file for
  synchronized documents and make repeated syncs idempotent.
- Media references in markdown use `![media:<docId>]()` placeholders, which
  the conversion hook turns into Lexical upload nodes.
- `structures` documents store parsed YAML verbatim in a JSON `data` field;
  consumers interpret the structure by document `name`.
- `site.yml` in a content repository supplies site-level values pushed into
  the `theme` global.

### Safety and preservation

- `content-bot` cannot publish or delete; anonymous writes are denied.
  Publish enforcement is server-side, not by convention.
- Synced collections are bot-owned; admin edits to synced fields may be
  overwritten by the next sync because the database is a read model.
- The container runs as UID/GID 1000, runs migrations at startup, exposes the
  health endpoint required by deployment, and keeps PostgreSQL private to the
  instance network.
- Secrets, customer data, generated credentials and runtime state are not
  stored in this repository.

## Tests and verification

- Integration and end-to-end test commands plus numbered acceptance criteria
  live in `+intent/tests.md`.
- `GET /api/health` returns 200; the production image runs migrations,
  seeds the initial admin idempotently and passes `scripts/test-image.sh`.
- Synced markdown produces Lexical drafts; repeat syncs are idempotent;
  `content-bot` cannot publish or delete.
- Published frontend routes render the correct template, metadata, feeds,
  canonical/hreflang output and theme CSS.
- Docs, search, versioning, i18n, consent behavior, plugin behavior and image
  parity are covered by the acceptance criteria in `+intent/tests.md`.

## Non-goals and limitations

- No authored site content is stored in this repository.
- No per-site styling is baked into the image; site differences are data and
  token-driven unless a structural renderer change requires an image release.
- Payload admin keeps Payload's default visual styling apart from explicitly
  integrated navigation/review affordances.
- S3 media storage remains deferred.
- The image is site-agnostic even when the primary current consumer is
  witconsult.de.

## Open items

- Design and implement cleanup for deleted or moved webtext files so stale
  remote documents do not remain live at old routes.
- Evaluate whether arr ever needs biti's Payload layout-builder surface; the
  current rendering model is markdown plus data-selected templates.
- Reconcile branch-flow, managed-template and inventory drift recorded in the
  2026-12-11 `wit-structure-check` audit without regressing arr-specific CI
  submodule authentication.
