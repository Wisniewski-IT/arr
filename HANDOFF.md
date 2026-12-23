# Handoff — deferred refactoring items and pending validation

State as of branch `nightshift-2026-12` after the 8-pass refactoring run
(see `REFACTOR_SUMMARY.md` for what was done and verified).

## 1. Full-suite validation on devansible (required before merge)

This machine has no Docker — `docker` is not even on PATH — so the
database-backed test suites could not run here. Everything below needs
PostgreSQL or a built image and must run on **devansible**:

```text
docker compose up -d                  # PostgreSQL for the int suite
npm run test:int                      # full vitest suite (201 tests; only media.int.spec.tsx ran here)
npm run test:e2e                      # playwright
npm run build                         # Next.js standalone build
./scripts/test-image.sh               # production image smoke test
```

What to watch for:

- `tests/int/jobs.int.spec.ts` exercises `markdownToSections` against a
  real database — it never ran here. Pass 4 rewrote that hook onto the
  shared `lib/markdown-pipeline` helper; ordering and error messages were
  preserved, but the DB-backed upsert/validation tests are the real proof.
- The `publishedContentHooks` factory (pass 5) is verified structurally
  (same function references, same order) but not through an actual
  publish/unpublish cycle — jobs/posts/pages integration tests cover that.
- `npm run build` type-checks the full app including paths vitest never
  imports.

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
