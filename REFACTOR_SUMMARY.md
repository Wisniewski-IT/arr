# Refactor summary — nightshift-2026-12

## 1. Overview

Goal: make the codebase easier to change, reduce duplication, improve
reliability. Eight small passes landed on `nightshift-2026-12`: a fixed
type-check gate, dead-code removal, new security-control tests, three
duplication extractions (markdown pipeline, collection write hooks,
structure fetch), one security fix for the raw-html sanitizer, and one
error-logging improvement. All passes preserve behavior except pass 7,
which is a deliberate security fix approved in the plan. Deferred items
and the pending full-suite validation on devansible are in `HANDOFF.md`.

## 2. Passes

| Pass | Commit | Files | +/- | Behavior-preservation check | Result |
|---|---|---|---|---|---|
| 1. Fix stale FixedImageContext in media int spec | `2ca4279` | 1 | +1/-1 | `npx tsc` error count 1→0; media.int.spec | pass, 102/102 |
| 2. Remove dead consent shim, fallback-img helper, queryMetrics | `15231ec` | 3 | +0/-29 | `rg` zero refs before delete; tsc; media.int.spec | pass, 102/102 |
| 3. Pin clampPublicFind contract tests | `4930d6c` | 1 | +65/-0 | new test-only file, 7 tests | pass, 7/7 |
| 4. Extract shared markdown-to-lexical pipeline | `34f9014` | 3 | +71/-65 | media.int.spec conversion/image tests | pass, 102/102 |
| 5. Share published-content write hooks | `e232aad` | 4 | +33/-36 | tsc; media.int.spec; structural wiring check (same function refs, same order, temp test 2/2) | pass |
| 6. Share fail-open structure fetch | `642f5ae` | 5 | +65/-87 | tsc; media.int.spec | pass, 102/102 |
| 7. Decode HTML entities before url scheme check (security fix) | `df910d7` | 2 | +45/-1 | 2 new regression tests (entity-encoded schemes stripped, legitimate entity urls kept); full media.int.spec | pass, 104/104 |
| 8. Log theme-global read failures in media visibility scan | `c01c267` | 1 | +5/-1 | tsc; lint; media.int.spec | pass, 104/104 |

## 3. Findings addressed vs. deferred

**Fixed:** stale test type error blocking the build gate; dead `consent.ts`,
`replacePictureWithFallbackImg`, `queryMetrics`; untested `clampPublicFind`;
markdown pipeline duplication (markdownToContent ↔ markdownSections);
collection hook wiring duplication (Pages/Posts/Jobs); structure-fetch
duplication (dashboard/docs/features/pricing); entity-encoding bypass in
`sanitizeMarkdownRawHtml` (live sink: reveal.js slide rendering); silent
theme-global catch in the media visibility scan.

**Audit correction:** the derivative-writer catches in `logo-derivatives.ts`
and `animated-derivatives.ts` flagged in the audit are `fs.access` existence
probes and intentional missing-derivative fallbacks, not defects — pass 8
therefore only touched `media-visibility.ts`.

**Deferred (details in HANDOFF.md):** blog taxonomy route duplication,
wit-space duplication, oversized modules, image-route 404 conflation,
internalToken duplication. **Separate upgrade tasks:** npm audit fixes,
Payload v4 deprecations, Next.js agentUpgrade flow.

## 4. Validation results

Commands actually run on this machine (no Docker available):

| Command | Outcome |
|---|---|
| `npx tsc --noEmit` | pass — 0 errors (baseline before pass 1: exactly 1 error) |
| `npx vitest run tests/int/media.int.spec.tsx` | pass — before 102/102, after 104/104 (2 sanitizer regression tests added) |
| `npx vitest run tests/int/clamp-public-find.int.spec.ts` | pass — 7/7 (new file) |
| `npm run lint` | pass — 0 errors, 74 warnings before and after (unchanged baseline) |
| `npm run test:int` (full suite, on devansible) | **pass — 210/210 tests, 19/19 files**, incl. `jobs.int.spec.ts` 13/13 |
| `npm run build` (as part of `test-image.sh` on devansible) | pass — production image built and smoke-tested green |
| `npm run test:e2e` | **not validly run** — hybrid tunnel attempt produced 5 failures, all traced to the environment (seed collisions with demo content, cross-machine filesystem for uploads, compile latency), none to the branch; still open, see HANDOFF.md §1 |

Tests runnable without a database: before 102, after 111 (104 media + 7
clamp), all passing. The full suite including the 13 DB-backed jobs tests
covering the rewritten markdown/hook paths passed on devansible
(`./scripts/test-vhost.sh`, 2026-12-23). One test-data fix was needed:
the demo content referenced a production avatar image that is genuinely
unreferenced and correctly protected (403); `agents.yml` now uses the
public reference production itself uses.

## 5. Risk areas

- **Pass 7 (security fix)** intentionally changes sanitizer output for
  entity-encoded URLs. Legitimate use of `&colon;`/`&#...;` inside safe
  (`https:`, relative) URLs is unaffected — verified by regression test —
  but content that relied on entity-encoded dangerous schemes surviving is
  now stripped. That was the point; a reviewer should confirm no content
  repo depends on the old hole.
- **Pass 4/5 extractions** move code without changing composition, verified
  by types, unit-level tests and structural identity — but publish-cycle
  behavior (sitemap resubmission, derived-cache invalidation, media
  visibility) is only fully exercised by the DB-backed suite. Review
  `src/lib/markdown-pipeline.ts` and `src/hooks/publishedContent.ts` first.
- **Pass 6**: the per-template data mapping now runs inside the shared
  failure boundary — same fallback semantics, but a reviewer should compare
  one template (e.g. `features.tsx`) against the old shape.
- No public API changes: collection slugs, field shapes, route signatures
  and exported helper contracts used outside src/ are unchanged.

## 6. Open questions and follow-ups

1. Run `npm run test:e2e` properly on devansible (fresh database, server
   and tests on one filesystem — HANDOFF.md §1) — the one remaining gate;
   everything else passed there on 2026-12-23.
2. Decide whether the image route should keep conflating DB errors into
  404 or start distinguishing 5xx (behavior decision, deferred).
3. Decide whether `component-showcase.tsx` ships in production or is
  dev-only — affects whether its 1360 lines are worth splitting.
4. Schedule the npm-audit and Payload-v4 deprecation work as separate
  tasks (HANDOFF.md §3).
