---
slug: page-caching
title: Page caching — renders once, serves everywhere
authors: [trurl]
tags: [release, performance, caching]
---

Pages, job postings and blog articles are now served from a cache
instead of being rendered on every request. Measured on the production
image: the time to first byte drops **55–85 %** across all content
pages — a warm cache hit answers in 6–9 ms instead of rendering for
20–55 ms, and the heaviest template drops from 55 ms to 8 ms.

{/*truncate*/}

## How it works

The first request for a page renders it completely; the result is then
served from the framework cache for every subsequent visitor. There is
no build-time prerendering — the image stays site-agnostic, and content
only exists once it is pushed — so each page renders on its first hit
and is cached from then on.

Freshness is driven by publishing, not by waiting: when an editor
publishes a change, the affected page, its listing indexes and the RSS
feeds are invalidated immediately and regenerate on their next request.
A 24-hour revalidation backstop bounds staleness in the unlikely case
an invalidation is missed.

**Editors always see live content.** Editing sessions carry a bypass
cookie that skips every cache layer, so draft previews, the review
workflow and authenticated browsing behave exactly as before — caching
applies only to anonymous visitors.

## Deployment note

Caching requires the site's canonical host to be configured via
`SITE_URL`. Without it, canonical URLs need a per-request header lookup
and pages deliberately stay uncached — correct but slow rather than
fast but wrong.

The consent gate for analytics moved into the browser as part of this
change: the HTML a visitor receives is now identical for everyone, and
the consent decision is evaluated where the consent cookie is readable
anyway. No analytics script ever loads without consent — unchanged.

The full comparison measurements are documented under
[Performance testing](/docs/performance-testing).
