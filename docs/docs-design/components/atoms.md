# Atoms

Indivisible primitives in `src/components/atoms/`. "Client" marks
`'use client'` components; everything else is a server component.
All style through `.`-prefixed contract classes + `var(--…)` tokens.

| Component | File | Purpose | Key props | Type |
|---|---|---|---|---|
| `Avatar` | `avatar.tsx` | rounded image/initials for a person or entity | `src`, `name`, `size` | server |
| `Button` | `button.tsx` | `.btn` action; link-styled when `href` is given | `variant` (`ghost`/`primary`/`secondary`), `size`, `loading`, `href` | server |
| `ColorSwatch` | `color-swatch.tsx` | design-token color preview (docs/theme pickers) | `token` | server |
| `Divider` | `divider.tsx` | section separator `<hr>` | `className` | server |
| `Fab` | `fab.tsx` | floating action button (M3) | `variant` (`branded`/`primary`/`secondary`/`surface`/`tertiary`), `icon`, `extended`, `size` | client |
| `IconButton` | `icon-button.tsx` | M3 icon-only round toggle action | `variant` (`filled`/`outlined`/`standard`/`tonal`), `icon`, `toggle`, `selected`, `onSelectedChange` | client |
| `Icon` | `icon.tsx` | inline SVG glyph, `currentColor`, 1em | `name` (`IconName`) | server |
| `Img` | `image.tsx` | `<img>` wrapper for Payload media URLs, lazy by default | `alt`, `src` | server |
| `Input` | `input.tsx` | text input atom | `type`, `className` | server |
| `Label` | `label.tsx` | form-control label with required marker | `htmlFor`, `required` | server |
| `Link` | `link.tsx` | link target policy (D08): external → new tab, internal → same tab | `href`, `target`, `rel` | server |
| `Progress` | `progress.tsx` | linear/circular progress indicator | `variant` (`circular`), `value`, `max`, `indeterminate` | server |
| `Ripple` | `ripple.tsx` | M3 ink ripple for interactive parents | — | client |
| `Select` | `select.tsx` | single-choice dropdown | `children` (options) | server |
| `SiteLogo` | `site-logo.tsx` | brand mark linking home | `logo` (media), `siteName` | server |
| `Skeleton` | `skeleton.tsx` | loading placeholder shape | `lines` | server |
| `Slider` / `RangeSlider` | `slider.tsx` | single-thumb / two-thumb native range sliders | `value`/`defaultValue`, `min`, `max`, `step`, `onChange`/`onRangeChange` | client |
| `Spacer` | `spacer.tsx` | token-scaled vertical gap | `size` (`sm`/`md`/`lg`) | server |
| `Spinner` | `spinner.tsx` | loading spinner, inherits context size | `label` | server |
| `Heading` / `Paragraph` / `Lead` / `Badge` | `text.tsx` | typographic primitives + `.badge` pill | `level` (Heading) | server |
| `Textarea` | `textarea.tsx` | multi-line input | `rows` | server |
| `ThemeToggle` | `theme-toggle.tsx` | binary light/dark icon button (`arr.theme` key; system-derived until first choice) | — | client |
| `TypePreview` | `type-preview.tsx` | typography token preview (docs) | `family`, `size`, `weight`, `sample` | server |

## Live preview

`src/components/component-showcase.tsx` renders every
atom/molecule/organism with fixture props — available two ways:

- dev route `/components` (`src/app/(frontend)/components/page.tsx`,
  `notFound()` in production)
- the [`showcase` page template](../page-templates.md) — same gallery as
  a real content page

The other root-level demo files (`chip-demo.tsx`, `drawer-demo.tsx`,
`modal-demo.tsx`, `search-demo.tsx`) are client-side demo triggers used
by the showcase for components that need real interaction handlers.

## Adding a component

1. Create `src/components/atoms/<name>.tsx` — semantic contract classes
   (`.name`, `.name-*`), token variables only, `'use client'` only when
   interactivity requires it.
2. Export it from `src/components/atoms/index.ts` (barrel `export *`).
3. Add a fixture section to `component-showcase.tsx` so it appears in
   the gallery.
4. Structural styles go to `biti` `tokens/shell.css` under the
   component's class prefix.
