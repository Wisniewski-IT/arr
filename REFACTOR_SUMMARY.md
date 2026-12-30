# Refactor summary — nightshift security hardening

## 1. Overview

Goal: behavior-preserving cleanup and security hardening with no user-visible
change except explicitly approved malicious-input or abuse-resistance hardening.
Four passes landed on `nightshift` and were merged into `main` (`a1a7c0d`):
safe hygiene and hydration correction, JSON-LD/consent output encoding,
template-aware media-reference extraction, and parser-based markdown raw-HTML
sanitization. Passes 2–4 deliberately change behavior only for unsafe or
malformed input. The explicitly approved conditional pass 5 landed on `main`
(`f59ff44`): chat session rotation is now bounded by a separate per-IP hourly
cap. `HANDOFF.md` carries deferred findings and validations that require
devansible/PostgreSQL/Docker infrastructure.

## 2. Passes

| Pass | Commit | Files | +/- | Check | Actual result |
|---|---|---:|---:|---|---|
| 1. Safe hygiene + hydration correctness | `faa8950` | 8 | +43/-46 | `npx tsc --noEmit --pretty false`; `npm run lint`; DB-free integration subset | final cumulative run passed — tsc 0 errors, lint 0 errors/74 pre-existing warnings, 182/182 tests |
| 2. JSON-LD and consent output encoding | `335d257` | 5 | +81/-3 | focused consent/job-detail specs | pass — 2/2 files, 2/2 tests |
| 3. Template-aware media-reference extraction | `ac94a65` | 3 | +40/-3 | media integration spec | pass — 117/117 tests in final cumulative run |
| 4. Parser-based raw HTML sanitization | `c031214` | 5 | +416/-53 | focused sanitizer specs; media + slide-deck specs; production build; adversarial smoke/fuzz harness | pass — 15/15 focused sanitizer tests, 117/117 media, 1/1 slide-deck, build exit 0, 20 deterministic adversarial cases and 500 generated combinations left no executable nodes/attributes |
| 5. Per-IP chat abuse cap | `f59ff44` | 6 | +75/-10 | focused chat-route spec; `tsc`; lint/webapp gate; staged secret scan | pass — 9/9 chat-route tests, tsc 0 errors, lint 0 errors/74 pre-existing warnings, no leaks found |

## 3. Findings addressed vs. deferred

Addressed:

- F1 stored-XSS bypass in markdown raw HTML sanitization. parse5 tokenization
  now matches browser handling of quoted `>` delimiters and malformed input;
  reveal.js comment directives are constrained; output is verified through the
  reveal-compatible marked rendering pipeline and fails closed to inert text.
- F2 JSON-LD script breakout through job-controlled strings.
- F3 consent-banner HTML injection through the theme privacy path.
- F4 media visibility false positives from ordinary prose `media:<id>` text.
- F5 duplicate barrel exports.
- F6 duplicated lazy `next/cache` loader logic.
- F7 silent logo-derivative hook failures.
- F8 `ThemeToggle` hydration-language mismatch.
- F9 chat rate-limit session rotation. The existing 20/hour per IP+session cap
  remains; a separate 100/hour per-IP cap now bounds client-controlled session
  rotation. Deployment inspection confirmed the public production arr backend path is
  firewall-limited to the single styra Traefik proxy; Traefik overwrite or
  append behavior puts the observed client address at the right of
  `x-forwarded-for`, which is the entry now used.

Intentional pass-4 expansion discovered during render verification: unsafe
markdown link destinations/autolinks and executable reveal code-fence metadata
were already live in the same slide-rendering sink. They are now neutralized by
the fail-closed fallback. Safe markdown links, normal fences, mermaid blocks,
arr-managed image markup and the representative demo slide document remain
unchanged in local checks.

Deferred:

- Prior lower-value findings remain deferred in `HANDOFF.md`: taxonomy-route
  duplication, oversized modules, image-route DB-error semantics,
  `internalToken` duplication and upgrade/dependency tasks.

## 4. Validation results

Commands actually run locally:

| Command | Outcome |
|---|---|
| `npx tsc --noEmit --pretty false` | pass — 0 errors |
| `npm run lint` | pass — 0 errors, 74 pre-existing warnings; `webapp-gate: ok` |
| DB-free vitest subset (`blog-tag-filter`, `card`, `chat-route`, `clamp-public-find`, `media`, `nav-caret`, `post-list`, `slide-deck`, `table-of-contents`, `theme-toggle`) | pass — 10/10 files, 182/182 tests |
| `vitest run tests/int/consent-manager.int.spec.tsx tests/int/job-detail.int.spec.tsx` | pass — 2/2 files, 2/2 tests |
| `vitest run tests/int/media.int.spec.tsx` | pass — 117/117 tests |
| `vitest run tests/int/media.int.spec.tsx -t "raw HTML sanitization"` | pass — 15/15 selected tests |
| `vitest run tests/int/slide-deck.int.spec.tsx` | pass — 1/1 test |
| `npm run build` | pass, exit 0 — compilation, TypeScript and static generation completed; expected local PostgreSQL `ECONNREFUSED` messages appeared because no database is available here |
| temporary deterministic adversarial harness (20 cases) | pass — no dangerous tags, event attributes, `srcdoc`, preview-link or unsafe URL attributes in rendered output; harness deleted |
| temporary generated adversarial harness (500 combinations) | pass — no dangerous rendered nodes/attributes; harness deleted |
| `bash scripts/scan-secrets.sh staged` | pass — no leaks found |
| `vitest run tests/int/chat-route.int.spec.ts` after pass 5 | pass — 9/9 tests |
| targeted markdownlint for changed markdown files | pass — 0 issues |
| `bash scripts/vale-lint.sh` | pass, exit 0 — 0 errors; existing docs warnings/suggestions remain |
| `./scripts/test-vhost.sh` | pass — fresh migrations; full PostgreSQL integration suite 23/23 files and 239/239 tests; Docker image smoke passed; dev site, docs, tokens and demo push passed (24 pages/32 posts/4 jobs/5 applications/20 media) |

The scripted demo publish/push emitted non-fatal `revalidatePath`/`revalidateTag`
static-generation-store invariant warnings; the hooks are fail-open in that
script context and the vhost pipeline exited 0.

Visual regression was run on 2026-12-30 with
`TEST_VHOST_SSH=root@192.168.2.80 bash scripts/test-visual.sh`: exit 1, 78
passed and 90 failed. The result is inconclusive rather than a regression
verdict because the accepted snapshots predate intentional visual feature work
merged before the nightshift passes (`2907b18` binary theme toggle, `49463bb`
Button/IconButton merger, `9bc9cf1` ghosted buttons, `f056dff` compact
IconButton density, plus biti/WIT updates). Most width-only failures had
pixel-identical page bodies after cropping the old horizontal-overflow strip;
the large showcase/styleguide diffs match those intentional component changes.
`HANDOFF.md` records the required two-stage retrospective baseline procedure.

Not yet validated:

- visual regression against a pre-nightshift baseline.
- real Playwright e2e.

## 5. Risk areas

- Pass 4 is the largest behavior-sensitive change. Malformed/unsafe content may
  normalize differently or degrade to inert text. The representative demo slide
  document and common markdown/mermaid/code examples were unchanged locally,
  but visual regression on devansible remains necessary because sanitizer
  normalization can alter authored HTML serialization.
- The render verifier uses direct `marked@4.3.0` plus a replication of reveal's
  code renderer because reveal bundles that parser internally. Outputs matched
  the bundled copy on the checked adversarial cases, but reveal upgrades need
  the parity re-checked.
- The fail-closed fallback intentionally removes markdown structure from input
  that still renders unsafely. This is correct for attack input but can be
  noticeable if a false positive appears; parser/renderer mismatch is therefore
  the main review area.
- Pass 3 narrows media-reference extraction in non-slide markdown. Content
  that unintentionally relied on prose `media:<id>` making media public no
  longer does so; that was the vulnerability being fixed.
- Pass 5 can newly return 429 for legitimate visitors who share a public IP
  and collectively exceed 100 valid chat messages/hour. Rate buckets remain
  in-memory and per Node process; they reset on restart and are not shared
  across horizontally scaled replicas.
- No public collection slugs, route signatures, field shapes or exported API
  contracts were changed.

## 6. Open questions and follow-ups

1. Either perform the two-stage pre-nightshift visual baseline documented in
   `HANDOFF.md`, or consciously accept the current drift as a forward-only
   baseline after human review.
2. Run real Playwright e2e on devansible using a fresh database and one shared
   filesystem, as documented in `HANDOFF.md`.
3. Schedule npm-audit and framework/dependency upgrade work separately.
