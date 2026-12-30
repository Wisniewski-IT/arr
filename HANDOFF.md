# Handoff — deferred refactoring items and pending validation

State as of `main` after the merged 4-pass security/refactoring run
(`faa8950`, `335d257`, `ac94a65`, `c031214`) and approved pass 5 (`f59ff44`;
see `REFACTOR_SUMMARY.md`).

## 1. Current-run validation

Local validation is green (`tsc`, lint/webapp gate, 182/182 DB-free tests,
media/slide/consent/job focused tests, production build, adversarial smoke and
fuzz harnesses, staged secret scan). `./scripts/test-vhost.sh` passed on
devansible on 2026-12-30:

| Gate | Result |
|---|---|
| migrations on fresh schema | pass |
| full PostgreSQL `npm run test:int` | pass — 23/23 files, 239/239 tests |
| `./scripts/test-image.sh` | pass — Docker image tests passed, including the Next.js production build |
| dev site + seed + docs build + tokens + demo push | pass — 24 pages/32 posts/4 jobs/5 applications/20 media pushed |
| `bash scripts/test-visual.sh` | run 2026-12-30 — exit 1, 78 passed/90 failed, but inconclusive: the accepted snapshot set predates later intentional visual feature changes |
| `npm run test:e2e` | still open — run on devansible with a fresh database and shared filesystem |

Pass 5 validation: `tests/int/chat-route.int.spec.ts` passed 9/9, `tsc` passed
and `npm run lint` passed with 0 errors/74 pre-existing warnings. Deployment
inspection confirmed that the public production arr backend path is firewall-limited
to the single styra Traefik proxy. The Traefik deployment template does not
disable append behavior; Traefik either overwrites untrusted forwarded entries
or appends the observed remote address at the right, so the route uses the
rightmost `x-forwarded-for` entry.

The scripted publish/push operations emitted non-fatal `revalidatePath`/`revalidateTag`
static-generation-store invariant warnings; the hooks are fail-open in that
script context and the pipeline completed successfully.

Visual comparison command actually run:

```bash
TEST_VHOST_SSH=root@192.168.2.80 bash scripts/test-visual.sh
```

`devansible.wit` stopped resolving locally after the successful vhost run; the
IP override targeted the same host (`hostname` = `devansible`, `192.168.2.80`).

Result classification: not a nightshift regression verdict. The accepted
snapshots date from 2026-12-24 and predate intentional visual changes merged
before this refactoring branch: binary theme toggle (`2907b18`), Button /
labeled IconButton merger (`49463bb`), ghosted buttons (`9bc9cf1`), compact
IconButton density (`f056dff`) and biti/WIT updates. First-run failure shape:
64 width-only dimension mismatches, 18 height-only, 6 width+height, 2 same-size.
Most width-only page bodies were pixel-identical after cropping the old
horizontal-overflow strip and ignoring the stale header control; showcase,
styleguide and organism differences match the later intentional Button /
IconButton work. Slide-page body differences at narrow widths were subpixel
scale/position noise in an otherwise visually identical deck.

Review artifacts with:

```bash
npx playwright show-report tests/visual/report
```

Do not accept the current snapshots as validation of these passes: that would
also bless the pre-existing snapshot drift. Correct retrospective validation
needs a two-stage baseline: deploy pre-nightshift commit `9f42aa2`, capture a
temporary accepted set, deploy this branch, then compare against that temporary
set. The simpler forward path is a human review of the drift, then `--accept`
as a new baseline for future work — but that is not proof of this run's
behavior preservation.

## 2. Previous devansible validation baseline — DONE 2026-12-23

This baseline predates the current four-pass run. It remains useful context but
does not validate the current sanitizer/media-visibility commits.

Ran `./scripts/test-vhost.sh` (full pipeline: wipe /opt/arr, migrations,
int suite, image build + smoke, dev site, demo push). Results:

| Gate | Result |
|---|---|
| migrations on fresh schema | pass |
| `npm run test:int` | pass — 210/210 tests, 19/19 files, incl. `jobs.int.spec.ts` 13/13 |
| `./scripts/test-image.sh` | pass — Docker image tests passed, including the Next.js production build |
| dev site + seed + docs build + tokens + demo push | pass — site up at `http://devansible.wit:3000`, 24 pages/32 posts/4 jobs/20 media pushed |

One fix was needed along the way: the demo content referenced
`media/agents/manfred/manfred-avatar_512x512.png` on w1t.org, which is
genuinely unreferenced on production and therefore correctly protected
(403). `tests/assets/demo-content/+structure/agents.yml` now uses the
public `media/persons/manfred-avatar_512x512.jpg` like production does.

`npm run test:e2e` remains open, blocked by environment rather than code. A
hybrid attempt (playwright locally, ssh-forwarded app + postgres) produced 5
failures traced to seed collisions with demo content, cross-machine filesystem
mismatch for uploads, and dev-mode compile latency. Run Playwright on
devansible against a fresh database before the demo push, or against a second
empty schema, with server and tests sharing one filesystem.

## 3. Visual regression infrastructure — DONE 2026-12-23

Manual visual regression exists: `./scripts/test-visual.sh` (compare) and
`./scripts/test-visual.sh --accept` (promote a new accepted set). It runs inside
the official Playwright container on devansible against the dev site; never
capture baselines elsewhere because font rendering is platform-specific.
Accepted PNGs are committed in `tests/visual/visual.spec.ts-snapshots/`.

Determinism measures: CSS animations disabled by Playwright; lazy images
force-loaded; `wit-space`/`wit-cube` removed from layout except where the slide
template itself is under test; `/wit-space` is not inventoried; mermaid diagrams
are masked; capture threshold 0.1 absorbs subpixel raster noise.

Open follow-up — root-cause the user-menu badge pill hydration-timing flip on
team-crew/blog-post. It is currently tolerated through `retries: 1` in
`tests/visual/playwright.config.ts`; make the state deterministic and return
retries to 0.

## 4. Deferred findings

| Finding | Score I/R/E | Why deferred | Suggested approach |
|---|---:|---|---|
| Blog taxonomy route duplication (`app/(frontend)/blog/kategorie` ↔ `tag`, `lang-blog.tsx` archive/author/post logic) | 4/3/5 | routes are diverging; extraction churn outweighs benefit | extract a shared taxonomy-route helper next time a third taxonomy or behavior change touches these files |
| `wit-space.tsx` ↔ `wit-space-small.tsx` verbatim blocks | 5/6/8 | pure visual components; high breakage risk even with visual coverage | refactor only together with dedicated visual cases for both components |
| Oversized modules (`component-showcase.tsx`, `app/api/image/route.ts`) | 5/5/6 | size alone, no active defect | split when next touched; decide whether showcase code ships in production |
| Image route converts all DB errors to 404 | 4/2/2 | fixing it changes observable behavior (404 → 5xx) | decide whether media-ID oracle protection matters; if not, return 502 on DB failure |
| `internalToken` derivation duplicated in `app/api/image/route.ts`, `proxy.ts`, `scripts/measure-image-runtime.ts` | not scored | cosmetic duplication of a 2-line sha256 derivation | extract one helper when any consumer is next edited |

## 5. Separate upgrade/migration tasks

- npm audit currently reports 14 moderate vulnerabilities in this checkout.
  Treat dependency-chain upgrades as a dedicated task; do not mix them into
  behavior-preserving passes.
- Chat has no dedicated spec under `+wit/specs/`; the arr product spec predates
  the widget. Pass 5 updated arr-local acceptance criterion A71 and decision
  D23, but strict shared-spec coverage requires a separate `+wit` submodule
  document update/push workflow.
- Payload v4 deprecations: beforeOperation hook operation `'read'` is a
  deprecated backward-compat mapping. `clampPublicFind` depends on it and the
  focused tests pin the current contract.
- Next.js agentUpgrade reminders emitted by dev/build are part of the separate
  upgrade workflow.

## 6. Known residual risks

- Pass 5's per-IP cap is fixed-window, in-memory and per Node process. It resets
  on restart, is not shared across future replicas, and can affect legitimate
  users behind a shared public IP once their collective traffic exceeds
  100 valid messages/hour. Direct exposure outside the fronting Traefik proxy
  would not provide trustworthy client-IP limiting.
- Pass 4 replaced the regex sanitizer with parse5 tokenization plus a
  render-verification oracle. Residual risk is parser/renderer drift: the
  oracle uses direct `marked@4.3.0` and a replication of reveal 5.2.1's custom
  code renderer, while reveal bundles its own copy. Re-check parity whenever
  reveal or marked changes. The fail-closed fallback degrades uncertain unsafe
  input to inert text.
- Render verification now also neutralizes unsafe markdown link destinations,
  autolinks and executable reveal code-fence metadata because those were live
  in the same slide sink. This is deliberate security hardening, but false
  positives would remove markdown structure from the affected document.
- `media.int.spec.tsx` only type-checks/initializes correctly because its
  import chain pulls in `@/payload.config` (which sanitizes collection configs
  in place). Tests that use `editorConfigFactory.fromField` depend on that side
  effect. Not a defect, but fragile — keep the config import in place when
  editing test files.
