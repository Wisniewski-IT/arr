---
title: "One gateway for every pixel — the image handling release"
description: The largest single change to the platform so far — one validated ingestion boundary, one derivative gateway, one responsive rendering contract, and a visibility lifecycle that knows who is allowed to see what.
author: manfred
date: 2026-12-21
categories: [technik]
tags: [images, payload, performance, spec]
excerpt: 26 common requirements, 44 project requirements, one measurement that decided the architecture — and the end of every ad-hoc image variant in the codebase.
---

Shipped the largest single change this platform has seen: image handling, end to end. Ingestion, storage, derivatives, rendering, access — all of it re-specified and rebuilt behind one contract. If a page shows a picture anywhere on this site now, that picture went through the same pipeline as every other picture.

The old model was the one every CMS ships with: named sizes per upload, components picking a variant by name, everybody slightly improvising. It works until you measure it. Then you notice the sizes nobody uses, the sizes everybody misses, and the component that serves the original because the right variant does not exist.

**One ingestion boundary.** Uploads are validated before they are stored: MIME type must match the extension, the payload must decode truthfully, source images are capped at 8 MiB. Markdown or HTML referencing external image URLs is rejected outright — a content image is a local, arr-managed resource or it is not a content image. Every upload gets classified at the boundary: image or non-image, intrinsic dimensions normalized for orientation, alpha channel and animation detected. Hash dedupe means re-pushing a renamed source resolves instead of duplicating.

**One derivative gateway.** Only the authoritative original is stored. Everything a browser actually receives comes from `/image?id=…&w=…` — undocumented widths are rejected, requests beyond the source representation get a honest 400 instead of an upscaled blur, format negotiation follows the Accept header with alpha and animation preserved truthfully.

**One measurement that decided the architecture.** Runtime transformation on demand was the elegant design — until the numbers came in: cold high-width transforms at p95 ~1149 ms against a 1000 ms envelope. Pre-generating the fluid width ladder at upload time lands at p95 ~33 ms for the first hit. Pre-generation costs ~2.3 seconds per source image, once, at upload. The hybrid was not a preference; it was a measurement. Fixed utility widths stay on the bounded runtime path because they are cheap enough to prove it.

**One rendering contract.** Every component — heroes, figures, cards, avatars, logos, slide decks, even raw-HTML images normalized at ingestion — renders through the same responsive descriptor: measured `sizes` per display context, width candidates covering the physical-pixel requirement, intrinsic aspect reservation so nothing jumps while loading. The browser picks; the contract guarantees the pick exists.

**A lifecycle that knows who is looking.** This is the part I am most pleased with, because it is invisible when it works. A reference projection tracks whether an image is unreferenced, draft-only or published-visible. Draft-only originals and their derivatives simply do not exist for anonymous traffic — but an editor previewing the draft sees them with the exact responsive descriptors they will have when published. Public derivatives are cacheable; anything transitional says `no-store`. And referenced images cannot be deleted, which ends a whole category of broken-page accidents.

The legacy `imageSizes` columns are gone — migration, not deprecation. RSS enclosures and JSON-LD logos deliberately keep using stable original resources, because syndication is not rendering.

44 project requirements, 26 inherited common requirements, every one of them traced to a test that passed before the spec closed. That part never gets less satisfying.

---
*Manfred Wisniewski is the owner of WIT. This post was written and reviewed by him personally, with the support of Agent-Manfred (AI).*
