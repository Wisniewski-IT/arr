# Handoff — deferred refactoring items and pending validation

State as of branch `nightshift-2026-12` after the 8-pass refactoring run
(see `REFACTOR_SUMMARY.md` for what was done and verified).

## 1. Validation on devansible — DONE 2026-12-23 (only e2e open)

Ran `./scripts/test-vhost.sh` (full pipeline: wipe /opt/arr, migrations,
int suite, image build + smoke, dev site, demo push). Results:

| Gate | Result |
|---|---|
| migrations on fresh schema | pass |
| `npm run test:int` | **pass — 210/210 tests, 19/19 files**, incl. `jobs.int.spec.ts` 13/13 (the DB-backed coverage of the rewritten markdown pipeline + hook wiring) |
| `./scripts/test-image.sh` | pass — "Docker image tests passed" (includes the Next.js production build) |
| dev site + seed + docs build + tokens + demo push | pass — site up at `http://devansible.wit:3000`, 24 pages/32 posts/4 jobs/20 media pushed |

One fix was needed along the way: the demo content referenced
`media/agents/manfred/manfred-avatar_512x512.png` on w1t.org, which is
genuinely unreferenced on production and therefore correctly protected
(403). `tests/assets/demo-content/+structure/agents.yml` now uses the
public `media/persons/manfred-avatar_512x512.jpg` like production does.

`npm run test:e2e` — **still open, blocked by environment, not by code.**
A hybrid attempt (playwright locally, ssh-forwarded app + postgres) got
5 failures, all traced to the setup, none to the branch:

- seed collisions: the e2e suite expects an empty database, but the vhost
  pipeline pushes demo content into it (unique `path`/`name` violations)
- ENOENT 500s: media uploaded through the tunnel was written to the
  *local* Windows filesystem, so the dev server could not serve it
- `beforeAll` timeouts: dev-mode on-demand compile plus tunnel latency

To run e2e for real: run playwright **on** devansible against a fresh
database before the demo push (or a second empty schema), with server
and tests sharing one filesystem. Positive signal despite the failures:
the write-time invalidation hooks fired correctly for pages/posts/jobs
during real publish cycles in the dev server logs.

## 1b. Visual regression — DONE 2026-12-23

Manual visual regression now exists: `./scripts/test-visual.sh` (compare)
and `./scripts/test-visual.sh --accept` (promote a new accepted set).
Runs inside the official playwright container on devansible against the dev
site — never capture baselines elsewhere, font rendering is platform-specific.
21 pages × 8 viewport/DPR pairs — the reference verification matrix of the
responsive-images spec (320×1, 360×3, 768×1/2, 1280×1/2, 1920×1, 2560×1);
accepted PNGs committed in
`tests/visual/visual.spec.ts-snapshots/`; review diffs with
`npx playwright show-report tests/visual/report`. Verified stable at 63 captures (3 viewports):
two consecutive comparison runs green after the baseline accept; re-verified
at 168 captures after aligning the viewports with the images-spec matrix.

Determinism measures: CSS animations disabled by playwright; lazy images
force-loaded by switching them to eager (scrolling them into view was
abandoned — it disturbs scrollspy highlights and races observer callbacks);
`wit-space`/`wit-cube` are removed from the layout entirely
(`display:none`) — they are runtime-seeded with Math.random and
JS-animated down to their own bounds, so even a mask box shifts between
captures; embedded slide decks (reveal.js) get the same treatment everywhere
except on the slide template itself; `/wit-space` is not in the
inventory at all; mermaid diagrams are masked; capture threshold 0.1
per-channel absorbs subpixel text-raster noise on dense wide-viewport pages.
The home hero therefore shows an empty area where the wireframe would be —
intended.

Open follow-up — root-cause the user-menu badge pill: the avatar+count pill
on team-crew/blog-post flips between collapsed and expanded depending on
hydration timing at capture. Currently tolerated via `retries: 1` in
tests/visual/playwright.config.ts. Find why the badge expands at all (demo
content vs async fetch) and make the state deterministic — then retries can
go back to 0.

## 2. Deferred findings (scored Impact ≤ Risk + Effort/2)

| Finding | Score I/R/E | Why deferred | Suggested approach |
|---|---|---|---|
| Blog taxonomy route duplication (`app/(frontend)/blog/kategorie` ↔ `tag`, `lang-blog.tsx` archive/author/post logic) | 4/3/5 | Routes are diverging; extraction churn outweighs benefit | Extract a shared taxonomy-route helper next time a third taxonomy or a behavior change touches these files |
| `wit-space.tsx` (1061 lines) ↔ `wit-space-small.tsx` verbatim blocks | 5/6/8 | Pure visual components; no visual regression tests exist, high breakage risk | Only refactor together with adding visual regression coverage (playwright screenshots) |
| Oversized modules (`component-showcase.tsx` 1360 lines, `app/api/image/route.ts` 459) | 5/5/6 | Size alone, no active defect | Split when next touched; component-showcase is demo/showcase code — consider whether it ships at all |
| Image route converts all DB errors to 404 (`app/api/image/route.ts`) | 4/2/2 | Fixing it changes observable behavior (404 → 5xx); needs an explicit decision | Decide whether media-ID oracle protection matters; if not, return 502 on DB failure |
| `internalToken` derivation duplicated in `app/api/image/route.ts`, `proxy.ts`, `scripts/measure-image-runtime.ts` | —/—/— | Not scored in audit; cosmetic duplication of a 2-line sha256 derivation | Extract to one lib helper when any of the three is next edited |

## 3. Separate upgrade/migration tasks (never in scope for the passes)

- **npm audit**: 7 vulns — `es-toolkit` high (fixable), `fast-uri` moderate
  (fixable), `esbuild` moderate chain (requires breaking downstream
  upgrades). Run `npm audit fix` for the fixable ones on a dedicated branch;
  esbuild needs a dependency-chain decision.
- **Payload v4 deprecations**: beforeOperation hook operation `'read'` is a
  deprecated backward-compat mapping (will become `find`/`findByID`).
  `clampPublicFind` depends on it — `tests/int/clamp-public-find.int.spec.ts`
  pins the current contract and will fail loudly when v4 changes it. Also
  `FileSize` type deprecation.
- **Next.js agentUpgrade reminders** emitted by `next dev`/`next build` per
  `experimental.agentUpgrade` — handle as their own upgrade task.

## 4. Known residual risks

- The raw-html sanitizer (pass 7) decodes numeric entities plus the
  scheme-relevant named entities (`colon`, `Tab`, `NewLine`). It is still a
  regex-based sanitizer, not a parser — defense in depth for authors who
  already have content-write access. If stronger guarantees are ever needed,
  the correct move is parsing the HTML with a real tokenizer, not extending
  the regexes.
- `media.int.spec.tsx` only type-checks/initializes correctly because its
  import chain pulls in `@/payload.config` (which sanitizes collection
  configs in place). Tests that use `editorConfigFactory.fromField` depend
  on that side effect. Not a defect, but fragile — keep the config import
  in place when editing test files.
