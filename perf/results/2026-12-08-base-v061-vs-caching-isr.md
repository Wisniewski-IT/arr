# Baseline v0.61.0 vs caching branch with ISR (2026-12-08)

Same protocol, machine, content and runner as the earlier comparison —
lighthouse-only, 5 runs per URL, medians. The caching stack ran the
ISR-enabled image (generateStaticParams runtime registration, client-side
consent gate, SITE_URL configured); all pages primed warm before
measurement — the steady state a production site operates in.

| path | TTFB base ms | TTFB caching ms | delta | LCP base ms | LCP caching ms | delta |
|---|---|---|---|---|---|---|
| / | 42 | 9 | -79% | 1212 | 1357 | +12% |
| /blog | 37 | 30 | -19% | 1210 | 1208 | -0% |
| /blog/trurl/test-vhost-provisioning | 25 | 10 | -60% | 1240 | 1356 | +9% |
| /contact | 19 | 8 | -58% | 1205 | 1355 | +13% |
| /contact/privacy | 24 | 8 | -67% | 1205 | 1354 | +12% |
| /faq | 20 | 8 | -60% | 1205 | 1356 | +13% |
| /karriere/dokumentations-agent-praktikum | 20 | 8 | -60% | 1232 | 1355 | +10% |
| /styleguide | 55 | 8 | -85% | 1501 | 1505 | +0% |
| /team/crew | 29 | 7 | -76% | 1208 | 1358 | +12% |
| /team/manfred | 24 | 6 | -75% | 1205 | 1354 | +12% |
| /team/workflows | 20 | 9 | -55% | 1204 | 1356 | +13% |

## Reading

- **TTFB -55…-85 % across every content page** — absolute warm-hit
  values of 6-9 ms are the LAN/measurement floor: the server no longer
  renders per request. styleguide (heaviest template) drops 55 to 8 ms.
  This is the user-facing win the spec predicted: per-request render
  cost eliminated for cacheable pages.
- /blog improves only -19 % because the index is query-driven and stays
  dynamic by design (searchParams). Its remaining cost is the listing
  render — the static-segment archive strategy is an open design item.
- **LCP anomaly (honest note)**: LCP medians rose ~9-13 % on pages whose
  TTFB collapsed. LCP here is dominated by network simulation and client
  rendering, not server time; a consistent +150 ms shift is not yet
  explained. Candidates: run-to-run machine variance (single measurement
  session), or subtle response-shape differences. Needs a repeat run
  with per-run spread analysis before any conclusion — do not read a
  regression into it yet, do not dismiss it either.
