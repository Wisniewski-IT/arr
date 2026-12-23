---
sidebar_position: 3
---

# Publishing images

How to provide image sources in content repositories so ARR renders them
correctly. This page is the authoring contract — the technical pipeline is
documented under [Image handling](/dev/images).

## The short version

1. Put the image file in the content repository's `media/` folder.
2. Reference it in markdown: `![Alt text](media/my-image.jpg)`.
3. ARR does everything else — responsive sizes, modern formats, orientation
   crops.

You never resize, compress or convert images for different screens yourself.
One good original is enough.

## Always use versioned filenames

Media has no draft state — a file is live the moment it syncs. What goes
through draft and release preview is the *reference* in the page markup.
So never overwrite an existing file: publish changed images under a new
name (`hero-v2.png`, not `hero.png`) and reference the new name in your
draft. The release preview then shows exactly what goes live, and
publishing switches the reference atomically. Overwriting the binary
behind an existing name instead changes every published page that uses
it — immediately, without preview.

## What makes a good original

| Rule | Why |
|---|---|
| JPEG, PNG, GIF, WebP, AVIF or SVG | other formats cannot be ingested |
| At most 8 MiB per file | hard upload boundary — larger pushes fail |
| As large as you have | ARR scales down, never up — a small original stays soft on large screens |
| Correct rotation baked in | ARR normalizes orientation automatically |
| PNG or WebP when transparency matters | JPEG cannot carry transparency |
| SVG only for genuine vector art | icons, logos, diagrams — not photos |

The biggest display width for content images is 2560 pixels. A full-width
hero benefits from an original close to that width; anything beyond it is
wasted bytes.

## Text alternatives

Every image needs alt text — the markdown image syntax carries it:
`![Team at the workshop](media/team.jpg)`. Write what the image shows, or
leave the brackets empty only for purely decorative images.

## What ARR generates automatically

- Width candidates matched to each visitor's screen, in AVIF/WebP with a
  compatible fallback.
- **Orientation art direction**: for landscape images, ARR pre-generates a
  portrait crop (4:5) focused on the image's attention center and serves it
  to portrait-orientation screens; portrait images get the inverse
  treatment. Square images are left as-is.
- Layout stability: images reserve their aspect ratio before loading.

## When the automatic crop is not enough

Attention-based cropping picks the most salient region, but editorial
judgment sometimes differs — a group photo's edge person matters, a product
must stay fully visible. In that case provide your own orientation variant
with `<picture>` markup:

```html
<picture>
  <source media="(orientation: portrait)" srcset="/api/media/file/team-portrait.jpg">
  <img src="/api/media/file/team.jpg" alt="Team at the workshop">
</picture>
```

Rules for this markup:

- `<source>` needs a `media` condition — `(orientation: portrait)`,
  `(orientation: landscape)`, `(min-width: 600px)`, `(max-width: 600px)`,
  or combinations joined with `and`. Nothing else is valid.
- `srcset` is exactly one uploaded image URL — no width or density
  descriptors (`480w`, `2x`); ARR generates all candidates itself.
- No `type` attribute — ARR negotiates formats at the gateway.
- The variant image must be uploaded like any other image before the
  content is pushed.
- The `<img>` fallback is mandatory and carries the alt text.

The authored variant wins over the automatic crop wherever its condition
matches. Width-only conditions (`max-width` etc.) coexist with the
automatic orientation crop instead of replacing it.

The `/api/media/file/<filename>` URL of an uploaded image is visible in the
media library.

## Width and height attributes

On raw `<img>` markup you may set `width` (and `height`) to constrain
display size, for example `<img src="..." width="600">`. ARR keeps the
aspect ratio truthful — never use the attributes to distort.

## What ARR rejects

- External image URLs (`https://…`) anywhere in content — images must be
  uploaded; ARR never fetches remote files.
- References to files that were not uploaded — push the image first or
  remove the reference.
- `<picture>` markup that violates the rules above — the push fails with a
  message naming the exact problem.

A rejected push means nothing goes live half-way: fix the markup and push
again.

## Slide decks

Slide content uses the same image references. Plain markdown images and
`<picture>` markup behave as everywhere else. Reveal.js background
attributes, CSS `url()` references and video posters reference the original
file only — they receive no responsive candidates in this phase.
