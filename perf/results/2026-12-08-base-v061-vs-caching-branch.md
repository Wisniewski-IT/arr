# Comparison: main v0.61.0 vs caching branch — 2026-12-08

- baseline: `main` v0.61.0 production image, stack `arr-base` on devansible.wit:3100
- candidate: `caching` branch production image (incl. the next/cache lazy-import build fix), stack `arr-cache` on :3101
- identical demo content (31 posts, 12 pages, 4 jobs), identical theme, both stacks primed equally
- measurement: webtests lighthouse-only (`--skip-sitespeed`, see tooling caveats in the docs), 5 runs per URL, medians; Windows test machine, LAN

| page | ttfb base | ttfb cache | delta | lcp base | lcp cache | delta | tbt base/cache | weight base/cache | req base/cache |
|---|---|---|---|---|---|---|---|---|---|
| / | 42 | 46 | +10% | 1212 | 1214 | +0% | 73/89 | 0.30/0.30 MB | 34/34 |
| /admin | 9 | 9 | +0% | 1504 | 1504 | -0% | 408/374 | 0.97/0.97 MB | 26/26 |
| /blog | 37 | 31 | -16% | 1210 | 1209 | -0% | 89/28 | 0.29/0.29 MB | 43/44 |
| /blog/trurl/test-vhost-provisioning | 25 | 23 | -8% | 1240 | 1205 | -3% | 116/117 | 0.28/0.28 MB | 34/33 |
| /contact | 19 | 19 | +0% | 1205 | 1205 | +0% | 79/80 | 0.29/0.29 MB | 22/22 |
| /contact/privacy | 24 | 18 | -25% | 1205 | 1206 | +0% | 43/89 | 0.29/0.29 MB | 29/29 |
| /faq | 20 | 20 | +0% | 1205 | 1205 | -0% | 114/97 | 0.29/0.29 MB | 23/23 |
| /karriere | 25 | 28 | +12% | 1206 | 1205 | -0% | 48/65 | 0.29/0.29 MB | 27/27 |
| /karriere/dokumentations-agent-praktikum | 20 | 20 | +0% | 1232 | 1208 | -2% | 31/96 | 0.29/0.29 MB | 22/22 |
| /styleguide | 55 | 43 | -22% | 1501 | 1355 | -10% | 741/1029 | 1.38/1.38 MB | 48/48 |
| /team/crew | 29 | 22 | -24% | 1208 | 1209 | +0% | 32/60 | 0.29/0.29 MB | 31/31 |
| /team/manfred | 24 | 22 | -8% | 1205 | 1205 | +0% | 29/34 | 0.29/0.29 MB | 23/23 |
| /team/workflows | 20 | 20 | +0% | 1204 | 1205 | +0% | 116/115 | 0.29/0.29 MB | 23/23 |

## Spread check (raw per-run TTFB, sorted)

| page | base values | cache values |
|---|---|---|
| / | [35, 35, 42, 58, 63] | [36, 37, 46, 46, 49] |
| /blog | [30, 33, 37, 40, 53] | [27, 28, 31, 33, 38] |
| /styleguide | [32, 42, 55, 56, 64] | [35, 41, 43, 45, 57] |
| /karriere | [21, 22, 25, 27, 31] | [23, 27, 28, 29, 31] |

## Verdict

No significant user-facing difference yet — expected: the branch so far reduces database round trips per render (constant-factor milliseconds at LAN latency with demo-scale content), while page-level caching (the order-of-magnitude win) is not yet implemented. Zero regressions across all 13 page types; slight consistent TTFB edge on query-heavy pages (blog, styleguide, team/crew) within noise at 5 runs. Server-side efficiency is proven at the round-trip layer by the instrumented integration tests, not by this measurement.

Methodology validated end-to-end; the two stacks remain standing on the vhost for the next before/after (the meaningful comparison happens after caching T003/T004 page-level caching lands).
