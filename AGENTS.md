# Instructions for AI agents

This repository is `arr`, the Payload CMS application for witconsult.de. Read `+wit/development/README.md`, `+wit/development/AGENTS.md` and `+intent/` before making changes.

## Rules

The shared rules in `+wit/AGENTS.md` (*Shared rules* section) apply. Additionally:

- The Payload database is a derived read model — never treat it as a source of truth; content and theme are pushed via the REST API.
- Do not store credentials, customer data, conversation logs or runtime state. Use the scanner-recognized placeholders in `+wit/development/conventions/secrets.md` for committed examples and local test fixtures; never commit raw secret-scan reports.
- Never use `>nul`, `2>nul` or other `nul` redirects in shell commands — under Git Bash they create a literal `nul` file in the working directory. Use `>/dev/null` / `2>/dev/null` instead.
- `.agents/skills/` is generated from `+wit/agents/skills/` — do not edit it by hand; run `scripts/sync-agent-skills.sh sync` (or let `tasks-archive`/CI keep it current) and commit the result with `skills-lock.json`.
- Do not ask to commit or deploy — the user does that on their own time.
- `CHANGELOG.md` tracks changes that ship in the image (`src/`, config, schema). If a change requires an image rebuild + redeploy to go live, add an entry under `## Unreleased`.
- Versioning is automated: every push to `main` bumps `package.json`/lock per conventional-commit level (`.github/workflows/version-bump.yml`), tags `vX.Y.Z` and rotates the changelog — write `feat:`/`fix:`/`perf:`/`BREAKING:` subjects accordingly. Docs version snapshots are cut manually on minor/major releases (`docs/README.md`).

## Commands

```text
build:  npm run build          (Next.js standalone; Dockerfile builds the image)
test:   npm run test:int       (vitest, needs PostgreSQL via docker compose up)
        npm run test:e2e       (playwright)
        ./scripts/test-image.sh (production image smoke test)
lint:   npm run lint && npx markdownlint-cli2 "**/*.md" && bash scripts/vale-lint.sh
vale:   bash scripts/vale-lint.sh  (English docs prose only)
types:  npx payload generate:types
scan:   bash scripts/scan-secrets.sh history  (staged changes: bash scripts/scan-secrets.sh staged)
trivy:  bash scripts/trivy.sh fs --scanners vuln,misconfig --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 --disable-telemetry --skip-dirs .git --skip-dirs .next --skip-dirs node_modules --skip-dirs docs/node_modules --skip-dirs docs/build --skip-dirs docs/.docusaurus --skip-dirs public/docs --skip-dirs coverage --skip-dirs test-results --skip-dirs playwright-report --skip-dirs .agents --skip-dirs biti --skip-dirs wit_pytools --skip-dirs +wit .
```

<!-- markdownlint-disable MD025 -->

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- markdownlint-enable MD025 -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
