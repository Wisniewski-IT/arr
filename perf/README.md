# perf — performance measurement evidence

Committed evidence and inputs for ARR performance comparisons. The full
method is documented in `docs/docs/performance-testing.md` — read that
first. Raw artifacts (videos, per-run JSON) live in the git-ignored
`perf-results/` at the repository root; only the small summaries and
aligned comparisons are committed here.

## Layout

- `urls-compare.txt` — the canonical URL list for version comparisons:
  one entry per page type that matters (homepage, listing, article,
  jobs list/detail, team pages, contact, admin login, styleguide).
  Every entry must return the same status on both versions before a
  measurement counts.
- `results/YYYY-MM-DD-<label>-summary.{json,md}` — the webtests summary
  of one labelled run, copied verbatim from `perf-results/<label>/`.
- `results/YYYY-MM-DD-<labelA>-vs-<labelB>.md` — the aligned comparison
  document: medians joined on the URL path (webtests compare cannot do
  this across two stacks, see the docs), the raw per-run spread, and an
  honest verdict.

## Producing a new comparison

1. Follow the protocol in `docs/docs/performance-testing.md` — two
   production-image stacks, identical content, identical invocation.
2. Copy both summaries here with the dated naming scheme.
3. Write the aligned comparison document. The medians live in
   `summary.json` under `pages.<key>.metrics.<metric>.median`. Join the
   two runs on `pages.<key>.url` (the exact measured URL, path part) —
   not on the key itself: keys are lossy (host+port embedded, slugs
   truncated, underscores ambiguous).
4. State the verdict honestly: overlapping per-run spreads are noise,
   not signal.

Measurements are evidence for the spec proofs (`+wit/specs/arr/caching`
T017, `+wit/specs/arr/webapp` T018) — they are project artifacts of this
repository and are not mirrored into shared repositories.
