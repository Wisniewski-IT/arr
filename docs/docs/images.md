---
sidebar_position: 4
---

# Image handling

Responsive image delivery is a central contract: every content image is
ingested through one validated boundary, stored as a single authoritative
original, and rendered through the `/image` derivative gateway — never
through per-component ad-hoc variants.

## Media model

The `media` collection carries read-only classification fields populated by
hooks at upload time:

- **`mediaKind`** — `image` | `non-image`; drives visibility rules and
  derivative eligibility.
- **`visibility`** — `public` | `protected`; derived from the reference
  projection, not editable directly.
- **`referenceState`** — `unreferenced` | `draft-only` | `published-visible`.
- **`intrinsicWidth`/`intrinsicHeight`** — orientation-normalized source
  dimensions.
- **`hasAlpha`**, **`animationState`** — format-fidelity metadata.

`sourceHash` (sha256) deduplicates per source repository; re-pushed or
renamed sources resolve to the existing document.

## Ingestion boundary

Uploads are validated at the input boundary: MIME type must match the file
extension, image payloads must decode truthfully, and multipart source
images are capped at 8 MiB with actionable error messages. Markdown, raw
HTML and `<picture>` inputs referencing external or non-local image URLs
are rejected — only ARR-managed local resources are valid content images.

## Derivative delivery

Only the authoritative original is stored in the upload collection. Browser
variants are produced by the `/image` gateway:

- `/image?id=<docId>&w=<width>` — undocumented widths are rejected; width
  requests beyond the source representation return `400` — images are
  never enlarged past their source representation.
- Format negotiation follows the request `Accept` header: AVIF/WebP when
  negotiated, JPEG/PNG fallback otherwise; alpha and animation semantics
  are preserved truthfully.
- Fluid width-ladder derivatives are **pre-generated at upload time**
  (measured: first-hit p95 ~33 ms vs ~1149 ms for cold runtime transforms);
  fixed utility widths stay on the bounded runtime path.
- Cache behavior follows visibility: public derivatives are cacheable,
  protected or transitional states emit `no-store`.

## Rendering contract

Components render images through one responsive descriptor: measured fluid
`sizes` per display context, width candidates covering the physical-pixel
requirement, fixed density descriptors for fixed layouts, intrinsic aspect
reservation (no layout shift) and declarative loading/priority. Applies
uniformly to heroes, figures, cards, avatars, logos, media objects,
WitSpace, slide decks and normalized raw-HTML images.

## Visibility and access

Anonymous file reads are constrained server-side to `visibility: public`
or `mediaKind: non-image`. Draft-only image originals and derivatives are
invisible to anonymous traffic; editors preview them with equivalent
responsive descriptors. Referenced images cannot be deleted. Non-image
media (fonts, documents) behavior is unchanged.

## Schema history

The legacy named `imageSizes` columns were removed by migration after all
callers moved to the responsive contract. RSS enclosures, JSON-LD logos and
favicon metadata use stable original resources.
