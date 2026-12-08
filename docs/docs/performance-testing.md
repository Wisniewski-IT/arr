# Performance testing

ARR performance work is evidence-driven: every optimization is measured
before and after, never assumed. Two complementary measurement layers
exist — server-side round trips inside the application, and user-facing
page speed from the outside. This page describes both and the standard
before/after comparison protocol.

## The two measurement layers

**Server layer — instrumented round trips.** `src/lib/payload.ts` wraps
Payload data access with counters (`runWithMetrics`): how many database
round trips and rows a code path costs. Integration tests assert on these
directly (for example a document with 20 link previews resolves in at most 2
queries). This layer proves efficiency per render and is the primary
evidence for the `+wit/specs/arr/webapp` budgets.

**User-facing layer — lab page speed.** The `webtests` runner (in the
`wit_pytools` repository, nothing to install in ARR) wraps sitespeed.io
and Lighthouse: repeated throttled page loads with per-page medians of
LCP, FCP, CLS, TBT, TTFB, page weight and request count. This layer
proves what a visitor actually gets — and it is the before/after evidence
for rendering-strategy and client-weight work.

## The comparison protocol

For comparing two versions (typically `main` vs a feature branch):

1. **Build production images of both versions** on the vhost. Never
   measure the dev server — it compiles per route on first hit and its
   timings are unrepresentative in both directions. Branch images are
   built directly on the vhost from a tarred tree (see
   `scripts/build-test-image.sh` for the general mechanism).
2. **Run both as separate stacks** with their own databases:
   `tests/docker-compose.image.yml` with distinct compose project names
   and ports (baseline 3100, candidate 3101 as used so far), binding
   `0.0.0.0` so the measurement machine can reach them.
3. **Push identical content into both** — same demo content, same theme,
   same media. The content is an input, not a variable: use the same push
   tooling version for both, executed from the dev container connected to
   both stack networks, with `DATABASE_URI` pointed at each stack's
   postgres in turn.
4. **Verify identical behavior**: every URL in the test list returns the
   same status code on both stacks before measuring.
5. **Prime both stacks equally** — one warm-up request per URL on each.
6. **Measure with `webtests`**, same machine, same browser, same engine,
   at least 5 runs per URL, medians only:

   ```bash
   PYTHONPATH=<parent of the wit_pytools checkout> python -m wit_pytools.webtests run \
       --urls perf/urls-compare.txt \
       --base-url http://devansible.wit:3100 --label base-<version> \
       --runs 5 --engine cdp --skip-sitespeed
   ```

   Then the same for the candidate on its port.
7. **Align before comparing**: `webtests compare` keys pages by
   host+port, so two stacks never match — extract the medians from both
   `summary.json` files and join on the path. A comparison table template
   lives in `perf/README.md`.

## Tooling caveats (measured 2026-12-08)

- `--engine cdp` is **not** a valid sitespeed.io connectivity engine
  (v44 accepts only `external`, `throttle`, `humble`); `throttle` needs
  Linux with NET_ADMIN. On Windows use `--skip-sitespeed` — Lighthouse
  applies its own consistent simulated throttling, which suffices for
  relative comparison as long as both sides use the identical invocation.
- `webtests compare <dirA> <dirB>` currently fails reading the directory
  as a file — pass the `summary.json` paths as a workaround.
- The first sitespeed invocation through plain `npx` can silently
  produce no output on Windows; check that `sitespeed/` output actually
  exists before trusting a run.

## Reading results honestly

- Compare medians, and check the raw per-run spread before believing a
  delta — overlapping spreads mean noise, not signal.
- TTFB is where server-side improvements show; LCP is dominated by
  network simulation and client rendering.
- Small demo datasets and LAN latency compress server-side differences
  to a few milliseconds — efficiency wins are proven at the round-trip
  layer; the user-facing layer primarily proves the absence of
  regressions until page-level caching lands.

## Storing measurements

Raw artifacts (videos, per-run Lighthouse JSON) stay local and
git-ignored in `perf-results/`. The committed evidence lives in
`perf/results/`: per label the `summary.json` + `summary.md`, plus a
manually aligned comparison document per before/after pair. File naming:
`YYYY-MM-DD-<label>-summary.*` and `YYYY-MM-DD-<labelA>-vs-<labelB>.md`.
These files are the reference evidence for spec proofs (caching T017,
webapp T018) — small, diffable, and permanent.
