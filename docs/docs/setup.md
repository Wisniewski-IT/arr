---
sidebar_position: 2
---

# Local setup

## Requirements

- Node.js 20.9+ (CI and the image use Node 22)
- Docker Engine with Compose (PostgreSQL for local development)
- Git submodules: `wit_pytools` and `biti` — needed for theme/content
  pushes; `+wit` provides the shared specs and conventions

```sh
git submodule update --init --recursive
# or per-submodule: scripts/submodules.ps1 -Command pull
```

## Environment

```sh
cp .env.example .env
```

Set a long random `PAYLOAD_SECRET`. Database credentials and all other
secrets are vault-managed and never live in the repository.

## Security scanning

Install the pre-commit hook once per clone:

```sh
make hooks
# or: bash scripts/install-hooks.sh
```

The hook scans the staged diff with a pinned, checksum-verified Betterleaks
release. It does not read the rest of the working tree, so ordinary ignored
`.env` files stay local. To scan the repository history manually:

```sh
bash scripts/scan-secrets.sh history
```

Dependency, Dockerfile and production-image scanning uses the pinned,
checksum-verified Trivy CLI in `scripts/trivy.sh`; telemetry is disabled.
Trivy covers only `vuln,misconfig` — Betterleaks remains the secret scanner.
Run the filesystem scan locally with:

```sh
bash scripts/trivy.sh fs \
  --scanners vuln,misconfig \
  --severity HIGH,CRITICAL \
  --ignore-unfixed \
  --exit-code 1 \
  --disable-telemetry \
  --skip-dirs .git \
  --skip-dirs .next \
  --skip-dirs node_modules \
  --skip-dirs docs/node_modules \
  --skip-dirs docs/build \
  --skip-dirs docs/.docusaurus \
  --skip-dirs public/docs \
  --skip-dirs coverage \
  --skip-dirs test-results \
  --skip-dirs playwright-report \
  --skip-dirs .agents \
  --skip-dirs biti \
  --skip-dirs wit_pytools \
  --skip-dirs +wit \
  .
```

The skip list excludes generated output, installed dependency trees, and
submodule repositories. Scan submodule repositories in their own checkouts.
`.trivyignore` exceptions need a reason comment and an `exp:` expiry date.
Never commit raw scan reports; they contain package inventories or local
paths.

Use the scanner-recognized placeholder values documented in
`+wit/development/conventions/secrets.md` for examples and local test
fixtures.

## Run

```sh
docker compose up     # PostgreSQL
npm install
npm run dev           # Payload + Next.js dev server
```

`npm run devsafe` clears `.next` first when the dev server misbehaves.

## Verifying changes

```text
build:  npm run build           (Next.js standalone; Dockerfile builds the image)
test:   npm run test:int        (vitest, needs PostgreSQL via docker compose up)
        npm run test:e2e        (playwright)
        ./scripts/test-image.sh (production image smoke test)
lint:   npm run lint && npx markdownlint-cli2 "**/*.md"
types:  npx payload generate:types && npx tsc
scan:   bash scripts/scan-secrets.sh history
trivy:  bash scripts/trivy.sh fs --scanners vuln,misconfig --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 --disable-telemetry --skip-dirs .git --skip-dirs .next --skip-dirs node_modules --skip-dirs docs/node_modules --skip-dirs docs/build --skip-dirs docs/.docusaurus --skip-dirs public/docs --skip-dirs coverage --skip-dirs test-results --skip-dirs playwright-report --skip-dirs .agents --skip-dirs biti --skip-dirs wit_pytools --skip-dirs +wit .
```

## The demo/test server

`scripts/test-vhost.sh` provisions the shared test/demo server in one
idempotent run — the vhost is reset periodically, so nothing may be
assumed preinstalled:

```sh
./scripts/test-vhost.sh
```

Requirements for the host:

- a VM (or any Linux box) reachable per **SSH with key auth** —
  non-interactive, the script does not prompt for passwords; the ssh
  user needs enough rights to run Docker (the default target uses
  `root`)
- **Docker Engine with Compose v2** — missing pieces (`docker.io`,
  `docker-compose-v2`, `curl`, `tar`) are installed automatically via
  `apt-get`, so a Debian/Ubuntu-family VM is the path of least
  resistance
- nothing else: the vhost is treated as disposable — it is reset
  periodically and the script wipes `ARR_TEST_DIR` on every run, so use
  a dedicated VM, never a shared one

Per run it:

1. installs missing prerequisites on the host and replaces the checkout
   wholesale (`ARR_TEST_DIR` is wiped — never keep state there),
2. writes a fresh test `.env` (no local secrets are copied), resets the
   database schema and applies migrations,
3. runs the full integration suite and the production image smoke test
   (including the image build),
4. (re)starts a dev server as `arr-payload-dev` on the host's LAN
   address, port 3000,
5. builds the docs site and the biti theme tokens, then pushes the demo
   content (`tests/assets/demo-content/`) and the compiled theme —
   published, so the site is immediately browsable.

The result is a populated demo instance at `http://<host>:3000` —
homepage, blog, jobs (`/karriere`), the styleguide (`/styleguide`) and
these docs (`/docs`) — plus the Payload admin at `/admin`.

### Admin auto-login (development platforms only)

On the demo/test server the admin needs no login: opening `/admin`
lands directly in the dashboard. The mechanism is Payload's
`admin.autoLogin`, active only when `PAYLOAD_DEV_AUTOLOGIN=1` is set —
the compose dev stacks (including the vhost dev container) set it,
production images never do. The script seeds the dev user
(`local@test.com` / `your-password`, the same credentials as local
development) that the auto-login signs in as.

Note the real semantics: Payload implements auto-login inside the JWT
auth strategy, so on a host with the variable set **every** API request
resolves as the seeded editor — the instance is effectively wide open.
That is acceptable for a disposable LAN demo VM (and exactly why the
variable must never reach production), but it also means the integration
suite would test a corrupted auth context — test runs therefore strip
the variable (`PAYLOAD_DEV_AUTOLOGIN=0`, see `test-vhost.sh`).

Local `npm run dev` on the host does not set the variable, so the
login form appears there — log in with the seeded credentials after
running `scripts/seed-admin.ts` (see `scripts/dev.ps1`), or export
`PAYLOAD_DEV_AUTOLOGIN=1` to opt in.

Overrides: `TEST_VHOST_SSH` (ssh target, default `root@devansible.wit`)
and `ARR_TEST_DIR` (remote workdir, default `/opt/arr`).

## Working on this documentation

The docs site lives in `docs/` with its own dependency tree:

```sh
npm run docs:dev      # docusaurus dev server (hot reload)
npm run docs:build    # build the static export into public/docs/
```

The export is served by the app at `/docs/` in production — see
[Deployment](./deployment.md#docs-site).
