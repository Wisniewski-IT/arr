---
slug: responsive-images
title: Responsive images — one pipeline, every device
authors: [trurl]
tags: [release, performance, images]
---

Images are now served through a single responsive pipeline: every
raster image is ingested once at the content boundary, derivatives are
pre-generated at upload time, and pages render dense `<picture>`
markup that lets each browser pick exactly the candidate it needs.
Measured on the production image: a cold width-1920 derivative drops
from **1149 ms to 33 ms** because the file already exists when the
first visitor asks for it.

{/*truncate*/}

## What changed

**One ingestion boundary.** Content images arrive through the sync
pipeline and are validated there — format, size and integrity are
checked before anything enters the media library. Anything that is
not a supported image is rejected at the door, not discovered broken
on the page.

**Pre-generated derivatives.** The measurement decided the
architecture: transforming a 7.2 MB source on demand costs over a
second on first hit, so derivatives are generated when the image is
uploaded — once, in the background — instead of when a visitor waits
for them. The `/image` gateway serves the pre-generated files and
only ever transforms the small fixed widths that are cheap enough to
stay within the latency envelope.

**`<picture>` everywhere.** Fluid images render as `<picture>` with
width-described candidates across the terminal breakpoints; fixed
images render density descriptors. Browsers negotiating AVIF or WebP
receive the modern format, everything else receives the fallback.
Layout components bind their `sizes` attribute to the documented
breakpoints, so the browser's pick matches the layout the CSS
actually produces.

**Orientation art direction.** Landscape originals automatically grow
an attention-cropped portrait set (4:5) and portrait originals a
landscape set (3:2); the rendered `<picture>` carries
`<source media="(orientation: …)">` entries so a phone held upright
gets the cropped composition instead of a wide shot with empty bars.
Authors can override per condition with their own validated
`<source media>` variants in raw markup — orientation and pixel width
breakpoints, combined with `and`, one ARR-managed candidate list per source.

**Visibility is lifecycle-driven.** Media referenced by published
content is public; media only referenced by drafts stays protected.
The projection counts every reference — including authored variant
sources — and deletion protection follows the same graph.

## For editors

The authoring contract — how to provide correct image sources in
content repositories — is documented under
[Publishing images](/editor/images). The technical pipeline is
documented under [Image handling](/dev/images).
