# arr

The Payload CMS application for witconsult.de — a site-agnostic image deployed
through the `wit.docker_apps` Ansible role. Supersedes
`github.com/ManfredWisniewski/docker-payload` as the app-code repository.

Design: `+wit/development/plans/payload/2026-09-29_plan-payload-website.md` —
intent and boundaries: `+intent/intent.md`.

Before making changes, read the shared WIT development guidance in
`+wit/development/` in this repository. Start with
`+wit/development/README.md` and `+wit/development/AGENTS.md`,
then read the relevant convention or best-practice files. These shared
definitions apply independently of which skill or AI agent is performing the
work.

## AI folders

- `/+intent` — intent and acceptance criteria (`intent.md`, `tests.md`)
- `/knowledge` — durable knowledge and decision records (`decisions.md`)
- `/+wit` — shared WIT knowledge base (conventions, templates, repo
  scripts); development guidance lives in `+wit/development/`
- `+wit/agents/` — rules all AI agents follow + shared agent skills (part of `+wit`)

## Contents

| Path | Purpose |
|------|---------|
| `+team/+tasks/` | task files — `backlog.md` plus one `<persona>.md` per agent or person |
| `src/` | Payload config, collections, globals, hooks and the Next.js frontend |
| `tests/` | integration (`int/`), end-to-end (`e2e/`) and image tests |
| `scripts/` | build, publish, seed and migration scripts; WIT-managed repo scripts |
| `docs/` | Docusaurus documentation site, baked into the image at `/docs/` |
| `public/` | static assets served by Next.js |
| `sites/` | per-site publish settings (`<domain>/site.mk`) |
| `perf/` | performance test scripts, baselines and measurement inputs |
| `structure/` | repo-owned taxonomies and structuring artifacts |
| `biti/` | submodule — theme tokens, fonts and design assets |
| `wit_pytools/` | submodule — `payloadtools` content/theme sync |

## What the app provides

- `pages` collection: `title`, `slug`, `path` (unique route), `markdownRaw`,
  `content` (Lexical richText), `sourcePath` (idempotency key), `sourceRepo`,
  `meta { title, description }`, `template` (renderer name, empty =
  default); drafts enabled.
- `media` collection: upload with `alt`, `caption`, `sourceHash` (sha256
  dedup), `sourcePath`.
- `users` collection: API-key auth (`useAPIKey`) plus a `role` field
  (`editor` / `content-bot`).
- `structures` collection: generic site-layout documents (`name`, `data`
  JSON, `sourcePath`, `sourceRepo`), synced from `<site>/+structure/*.yml` in
  the content repository; drafts enabled. The `navigation` doc drives the
  header menu (`data.items[*].{label, path}`).
- `theme` global: `cssLight`, `cssDark`, `meta { siteName, fontFamily }` —
  per-site styling as data, pushed via `POST /api/globals/theme`.
- markdown → Lexical: the `pages` `beforeValidate` hook converts `markdownRaw`
  server-side; clients send plain markdown and `![media:<id>]()` placeholders.
  A heading may carry an explicit anchor id in kramdown/Pandoc attribute
  syntax — `## Title {#some-id}` renders as `<h2 id="some-id">Title</h2>` —
  for stable fragment links (`/faq/glossar#some-id`). Ids match
  `[a-z0-9][a-z0-9-]*`; headings without `{#id}` render without an `id`
  (no slugger fallback — explicit ids only, by design). A link may carry
  a target override in the same syntax — `[text](url){target="_blank"}` —
  to override the link-target policy (decision D08): absolute `http(s)`
  URLs open in a new tab, everything else in the same tab. Allowed
  values: `_blank`, `_self`, `_parent`, `_top`; invalid values stay
  visible as literal text so typos surface in the draft preview. A link
  may also carry a hover preview — `[text](path){preview}` fetches the
  linked doc's section (`#fragment`) or meta description into a
  `RichTooltip`; `{preview="…"}` shows literal text instead.
- D04 review gate: only `editor` may set `_status: 'published'`; the
  `content-bot` can create/update drafts but cannot publish or delete.
- Frontend: a site shell (header with `theme.meta.siteName` + `navigation`
  menu, `main`, footer) wraps `app/(frontend)/[[...path]]`, which renders
  published pages by route; `theme` CSS is injected into `<head>`.

## Requirements

- Docker Engine with Compose
- Node.js 20.9+ for local development, or Docker for the provided development
  workflow
- PostgreSQL for local development or deployment

Submodules (`+wit`, `wit_pytools`, `biti`) are needed for theme/content
pushes — `biti` supplies the token CSS, fonts and design assets:

```sh
git submodule update --init --recursive
# or per-submodule: scripts/submodules.ps1 -Command pull
```

## Security scanning

arr scans commits with Betterleaks v1.10.1. `scripts/scan-secrets.sh`
downloads the pinned release on first use and verifies it against embedded
SHA-256 checksums.

Install the pre-commit hook once per clone:

```sh
make hooks
# or: bash scripts/install-hooks.sh
```

The `pull-on-open` VS Code task also installs it. The hook scans the staged
diff, not the working tree, so legitimate ignored `.env` files are not read.

Manual secret scans:

```sh
bash scripts/scan-secrets.sh staged   # staged changes
bash scripts/scan-secrets.sh history  # full arr git history
```

GitHub runs the same full-history scan on every push; image publication in
`build.yml` depends on the scan.

arr scans dependencies, Dockerfile configuration and the production image
with Trivy v0.77.0. `scripts/trivy.sh` downloads the pinned release on first
use, verifies embedded SHA-256 checksums and disables telemetry for every
invocation. Secret scanning remains Betterleaks-only; Trivy runs with the
`vuln,misconfig` scanners.

Manual filesystem scan:

```sh
bash scripts/trivy-fs-scan.sh
```

The scan script skips generated output, installed dependency trees and
submodule checkouts by default. arr adds its generated documentation output
through `.trivy-skip-dirs`. Scan submodule repositories in their own
checkouts.
GitHub runs the filesystem scan for scan-relevant dependency, container and
configuration changes and daily; `build.yml` runs it again as an
image-publication gate. Before the existing multi-arch publish step, the
image workflow builds and scans a local `linux/amd64` image. A local
equivalent is:

```sh
docker buildx build --platform linux/amd64 --load -t arr:image-scan .
bash scripts/trivy.sh image \
  --scanners vuln,misconfig \
  --severity HIGH,CRITICAL \
  --ignore-unfixed \
  --exit-code 1 \
  --disable-telemetry \
  arr:image-scan
```

Use the scanner-recognized placeholder values documented in
`+wit/development/conventions/secrets.md` for committed examples and local
test fixtures. `.betterleaksignore` contains reviewed fingerprints for
local/test findings already present in arr history. To accept a false
positive, first rotate anything real, then copy only the finding's
`Fingerprint` line into `.betterleaksignore` in a reviewed change. Reports
used for that review belong outside the repository and must be deleted
afterwards — raw scan reports contain matched secret values and must not be
committed.

`.trivyignore` is only for reviewed vulnerability or misconfiguration
exceptions. Every entry needs a reason comment and an `exp:` expiry date;
upgrade vulnerable dependencies instead where a fix exists. Raw Trivy
reports are not committed because they contain package inventories and
local paths.

## Local development

Create a local environment file and set a long random `PAYLOAD_SECRET`:

```sh
cp .env.example .env
```

Start Payload and PostgreSQL:

```sh
make dev            # or: docker compose up
```

`make dev` uses docker compose when Docker is installed; otherwise
`scripts/dev.ps1` sets up a local PostgreSQL via scoop (first run only)
and runs `npm run dev` natively — same `payload_test` credentials and
`DATABASE_URI` as the compose stack.

The local application is available at `http://127.0.0.1:3000`. The health
endpoint is `http://127.0.0.1:3000/api/health`.

On the native path, `make dev` also migrates the schema and seeds a
dev-only user — admin login `local@test.com` / `your-password` with a
pre-provisioned API key. `make publish-local` runs the publish preflight and
then pushes theme, site config and content to the local instance; it defaults
to that seeded key. Set `$env:PAYLOAD_API_KEY` to override. The preflight
stops the push when publish inputs contain unresolved git conflict markers.

For design testing, `make demo` pushes the mockup site in
`../obs-seo-witconsult/demo` (all templates + element showcase) instead.
In dev mode a theme switcher (bottom right) toggles between all compiled
biti theme variants — arr/trurl/wit × light/dark — without repushing.

## Production image

The Dockerfile builds a standalone Next.js image from
`node:22.24.0-trixie-slim`. Debian slim is used instead of Alpine because the
target Docker host cannot load the Alpine Sharp native dependency. The image
runs as UID/GID `1000:1000`, runs Payload migrations through the image
entrypoint before startup, exposes port `3000`, and includes the Payload
configuration and seed script required by the Ansible integration. npm, Yarn
and Corepack are removed from the production stage because runtime startup
uses the bundled `node` scripts only.

Build locally:

```sh
docker build -t arr:test .
```

The deployment image must be published to GHCR with an immutable tag and
digest. Configure the resulting repository, tag, and digest as
`payload_image_repository`, `payload_image_tag`, and `payload_image_digest` in
the Ansible host variables.

## Image tests

Run the Docker image smoke tests before publishing or deploying:

```sh
./scripts/test-image.sh
```

The test builds the production image from the Dockerfile, starts it with
PostgreSQL, verifies that the runtime uses UID/GID 1000, runs the bundled
migrations, checks `/api/health`, and runs the bundled admin seed command
twice to verify idempotence. The temporary Compose stack and PostgreSQL volume
are removed automatically when the test exits.

Use a different local port if port `3011` is already in use:

```sh
PAYLOAD_TEST_PORT=3012 ./scripts/test-image.sh
```

## Visual regression tests

Visual comparison runs manually on the devansible vhost — never in CI and
never locally, because screenshots are only comparable within one rendering
environment (fonts and rasterization differ across platforms). Captures run
inside the official playwright container against the dev site at
`http://devansible.wit:3000`, covering 21 demo pages × 8 viewport/DPR pairs — the reference verification
matrix of the responsive-images spec (`+wit/specs/arr/images/spec.md`):
320×1, 360×3, 768×1, 768×2, 1280×1, 1280×2, 1920×1, 2560×1. DPR is part of
the matrix because it decides which srcset candidate the browser picks.

```sh
./scripts/test-visual.sh           # compare against the accepted snapshots
./scripts/test-visual.sh --accept  # re-capture and promote the accepted set
```

A comparison run never mutates the accepted set in
`tests/visual/visual.spec.ts-snapshots/` (committed PNGs) — promotion is
always the explicit `--accept` step. Review differences with:

```sh
npx playwright show-report tests/visual/report
```

The report shows side-by-side, diff-overlay and slider views per failure.
Typical update workflow: `--accept` and commit before the update, deploy,
run the comparison, review the report, then either fix or `--accept` and
commit the changed PNGs so reviewers can see the visual diff in git.

Nondeterministic components are stabilized before capture: CSS animations
are disabled, lazy images are switched to eager (scrolling them into view
disturbs scrollspy state), `wit-space`/`wit-cube` are removed from
the layout entirely (runtime-seeded randomness down to their element
bounds), embedded slide decks are hidden except on the slide template
itself, `/wit-space` is not inventoried at all, mermaid diagrams are
masked, and a 0.1 per-channel threshold absorbs subpixel text-raster noise.
Pages and viewports live in `tests/visual/inventory.ts` — extend
there.

## Publish to GHCR

GitHub Actions (`.github/workflows/build.yml`) builds and pushes the image to
`ghcr.io/wisniewski-it/arr` on pushes to `main` (`sha-<commit>` tag) and
`v*` tags. Update `payload_image_repository` in the Ansible host vars
accordingly. To publish manually, `scripts/publish-ghcr.sh` builds the image, runs
`scripts/test-image.sh` first, reads the GitHub token without echoing it,
publishes only after the tests pass, and records Ansible-ready values in
`image-digest.yml`:

```sh
./scripts/publish-ghcr.sh test-20260928-1400
```

Use the recorded `sha256:` digest in the Ansible host variables. Do not use
`latest`:

```yaml
payload_image_repository: "ghcr.io/wisniewski-it/arr"
payload_image_tag: "sha-<commit>"
payload_image_digest: "sha256:<64-hex-character-digest>"
```

The `arr` package is public, so the Docker host pulls anonymously and
`payload_instance_secrets` needs no `registry_username`/`registry_token`. If
the package is ever made private, add those two vault values (a GitHub
username plus a `read:packages` token) and the role logs in before pulling.

## Application contract

The Ansible integration expects:

- `GET /api/health` to return HTTP 200 JSON;
- PostgreSQL through `DATABASE_URI` (`DATABASE_URL` still accepted as a
  fallback);
- media storage at `/app/media`;
- image uploads without Sharp-based resizing on the current test host;
- `seed-admin.js` to create the first admin idempotently;
- `PAYLOAD_SEED_ADMIN_EMAIL` and `PAYLOAD_SEED_ADMIN_PASSWORD` for the seed
  command (`PAYLOAD_SEED_ADMIN_API_KEY` optionally sets an API key); and
- `PAYLOAD_SECRET` to be supplied through the Ansible vault; and
- `PREVIEW_SECRET` for the admin draft-preview link, also through the vault;
- optionally `GSC_SITE`, `GSC_CLIENT_EMAIL` and `GSC_PRIVATE_KEY` for
  Search Console sitemap resubmission (setup: `README_setup.md`);
- optionally `CHAT_WEBHOOK_URL` (+ `CHAT_WEBHOOK_SECRET`) to enable the
  visitor chat widget that proxies messages to a chat backend webhook;
  unset means no widget markup and `/api/chat` answers 404. `CHAT_TITLE`,
  `CHAT_GREETING`, `CHAT_DISCLOSURE` and `CHAT_AVATAR` (assistant image path) override the widget labels; the
  disclosure is shown as the first message before any visitor input
  (AI-transparency requirement). Abuse limits: 20 messages/hour per
  session, 100/hour per client IP, 5 concurrent upstream requests.

The content sync contract (fields, endpoints, draft-only writes) is documented
in `wit_pytools/payloadtools/+intent/INTENT.md`; the content repository holds
`.arrcontent.yml` with the mapping rules.

Do not commit `.env`, generated secrets, image credentials, or production
database credentials.
