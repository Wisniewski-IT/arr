---
sidebar_position: 3
---

# Tokens and theming

## Token sources

Design tokens live in the `biti` submodule as DTCG sources
(`$value`, `$type`, `$description`) under `biti/tokens/src/<theme>/`.
Public themes: `arr` and `wit` (further themes exist for internal use).

Two tiers (per `+wit/design/bestpractices/design-tokens.md`):

1. **Primitive** — raw palettes and scales (`color.gold.500`,
   `space.4`, `font-size.md`). Never used directly in component CSS.
2. **Semantic** — purpose-named aliases referencing primitives
   (`surface.base`, `text.primary`, `accent.base`). Components use only
   these. A component tier exists only when a component needs a value no
   semantic token expresses.

Light and dark are two semantic token sets over the same primitives.
CSS output is `:root, [data-theme="light"] { … }` plus
`[data-theme="dark"] { … }` (semantics only). Token paths are
lower-case, dot-separated; CSS variables are the kebab-cased path
(`--surface-base`, `--font-size-2xl`).

## Build

```sh
npm --prefix biti/tokens run preview   # Terrazzo build + preview
```

Outputs `biti/tokens/build/css/<theme>-light.css` and
`<theme>-dark.css` (generated — never edit or commit). `shell.css`
(shared structural rules) and `tokens/src/<theme>/shell.css`
(theme-scoped rules) are appended to the outputs.

## Push to a site

The root Makefile compiles the tokens and pushes them to the `theme`
global via `wit_pytools.payloadtools`:

```sh
make theme SITE=witconsult.de   # THEME comes from sites/<site>/site.mk (default: wit)
```

- `theme:` runs `tokens` first, then
  `payloadtools theme --css-light …/<theme>-light.css --css-dark …/<theme>-dark.css $(FONT_ARGS)`.
- Per-site theme: `sites/<site>/site.mk` can override `THEME`; the
  default is `wit`.
- Fonts: `FONT_ARGS_<theme>` uploads every matching file from the
  seo-wit font assets via `--font "Family=glob"` — the shared
  `assets/fonts/` directory for the wit-theme sites and the site-local
  copy for `manni.info`. `FONT_VARS_<theme>` passes `--font-var`
  overrides binding the token typefaces (`…-body`, `…-display`,
  `…-heading`). The `wit` and `manni` themes set **Outfit** for
  display/heading and **IBM Plex Sans** for body; their shell CSS sets
  standard paragraphs in **IBM Plex Serif**. `arr` uses Open Sans +
  Gentium Book Basic.

The docs site vendors its own copy of the wit webfonts:
`npm --prefix docs run tokens` copies the font files into
`docs/src/css/fonts/` and refreshes the vendored token snapshot in
`docs/src/css/tokens/` — the docs site therefore uses the same
Outfit/IBM Plex faces as the published `wit` theme.

## The `theme` global

`src/globals/Theme.ts` — site styling as data, pushed via the REST API:

| Field | Purpose |
|---|---|
| `cssLight` / `cssDark` | compiled theme CSS, injected verbatim (a `beforeValidate` hook rejects any value containing `</`) |
| `logo` | brand mark rendered in the site header |
| `favicon` | rendered as `<link rel="icon">` when set |
| `tracking.google` | GA4/Google-Tag id — loads `gtag.js` (consent-gated, D12) |
| `consent.privacyPath` | privacy page linked from the consent banner |
| `meta.siteName` | document title + header fallback text |
| `meta.lang` | ISO code of the default content tree → `<html lang>` |
| `meta.fontFamily` | pushed font family metadata |

`src/app/(frontend)/layout.tsx` fetches the global and emits
`cssLight`/`cssDark` as `<style>` tags in `<head>` (selectors like
`:root` and `[data-theme="dark"]` are part of the compiled output).

## Light/dark resolution

- The user's explicit choice is stored in the `arr.theme` localStorage
  key as `light` or `dark`; no system sentinel is persisted.
- A missing or invalid stored value → follow `prefers-color-scheme`,
  including live changes.
- A `beforeInteractive` inline script (`THEME_INIT` in the root layout)
  applies `data-theme="dark"` to `<html>` before first paint — no
  flash.
- `ThemeToggle` (`src/components/atoms/theme-toggle.tsx`) renders an
  icon button that is disabled until hydration; activation stores the
  opposite explicit mode, clears any dev variant and dispatches the
  `arr:theme-mode` event.

## Dev-only theme variants

`getThemeVariants()` (`theme-variants.ts`) reads every
`biti/tokens/build/css/*-light|dark.css` file (override the directory
via `THEME_VARIANTS_DIR`), re-scopes its `data-theme` selectors to a
`data-variant="<file-stem>"` attribute, and injects it last so it wins
while set. In production the list is empty.

`ThemeSwitcher` (`theme-switcher.tsx`) renders a select to preview each
compiled variant; the choice is stored under the `theme-variant`
localStorage key and applied via `documentElement.dataset.variant`.
Variants apply on every page — including the
[component showcase](components/atoms.md#live-preview).
