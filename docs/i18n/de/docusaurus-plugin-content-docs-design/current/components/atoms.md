# Atoms

Unteilbare Primitive in `src/components/atoms/`. „Client" markiert
`'use client'`-Komponenten; alles andere sind Server-Komponenten.
Alle stylen über `.`-präfixierte Vertragsklassen + `var(--…)`-Tokens.

| Komponente | Datei | Zweck | Zentrale Props | Typ |
|---|---|---|---|---|
| `Avatar` | `avatar.tsx` | rundes Bild/Initialen für eine Person oder Entität | `src`, `name`, `size` | server |
| `Button` | `button.tsx` | `.btn`-Aktion; link-styled bei `href` | `variant` (`ghost`/`primary`/`secondary`), `size`, `loading`, `href` | server |
| `ColorSwatch` | `color-swatch.tsx` | Design-Token-Farbvorschau (Doku/Theme-Picker) | `token` | server |
| `Divider` | `divider.tsx` | Abschnittstrenner `<hr>` | `className` | server |
| `Fab` | `fab.tsx` | Floating Action Button (M3) | `variant` (`branded`/`primary`/`secondary`/`surface`/`tertiary`), `icon`, `extended`, `size` | client |
| `IconButton` | `icon-button.tsx` | M3-Icon-Only-Toggle-Button | `variant` (`filled`/`outlined`/`standard`/`tonal`), `icon`, `toggle`, `selected`, `onSelectedChange` | client |
| `Icon` | `icon.tsx` | Inline-SVG-Glyph, `currentColor`, 1em | `name` (`IconName`) | server |
| `Img` | `image.tsx` | `<img>`-Wrapper für Payload-Media-URLs, lazy per Default | `alt`, `src` | server |
| `Input` | `input.tsx` | Text-Input-Atom | `type`, `className` | server |
| `Label` | `label.tsx` | Form-Control-Label mit Required-Marker | `htmlFor`, `required` | server |
| `Link` | `link.tsx` | Link-Target-Policy (D08): extern → neuer Tab, intern → selber Tab | `href`, `target`, `rel` | server |
| `Progress` | `progress.tsx` | linearer/kreisförmiger Fortschrittsindikator | `variant` (`circular`), `value`, `max`, `indeterminate` | server |
| `Ripple` | `ripple.tsx` | M3-Ink-Ripple für interaktive Eltern | — | client |
| `Select` | `select.tsx` | Single-Choice-Dropdown | `children` (Optionen) | server |
| `SiteLogo` | `site-logo.tsx` | Brand-Mark mit Home-Link | `logo` (Media), `siteName` | server |
| `Skeleton` | `skeleton.tsx` | Lade-Platzhalter-Form | `lines` | server |
| `Slider` / `RangeSlider` | `slider.tsx` | Single-/Two-Thumb-Range-Slider (nativ) | `value`/`defaultValue`, `min`, `max`, `step`, `onChange`/`onRangeChange` | client |
| `Spacer` | `spacer.tsx` | token-skalierter vertikaler Abstand | `size` (`sm`/`md`/`lg`) | server |
| `Spinner` | `spinner.tsx` | Lade-Spinner, erbt Kontextgröße | `label` | server |
| `Heading` / `Paragraph` / `Lead` / `Badge` | `text.tsx` | typografische Primitive + `.badge`-Pill | `level` (Heading) | server |
| `Textarea` | `textarea.tsx` | mehrzeiliges Input | `rows` | server |
| `ThemeToggle` | `theme-toggle.tsx` | binärer Light/Dark-Icon-Button (`arr.theme`-Key; systemabgeleitet bis zur ersten Wahl) | — | client |
| `TypePreview` | `type-preview.tsx` | Typografie-Token-Vorschau (Doku) | `family`, `size`, `weight`, `sample` | server |

## Live-Vorschau

`src/components/component-showcase.tsx` rendert jedes
Atom/Molecule/Organism mit Fixture-Props — auf zwei Wegen verfügbar:

- Dev-Route `/components` (`src/app/(frontend)/components/page.tsx`,
  `notFound()` in Production)
- das [`showcase`-Seiten-Template](../page-templates.md) — dieselbe
  Galerie als echte Content-Seite

Die anderen Demo-Dateien auf Root-Ebene (`chip-demo.tsx`,
`drawer-demo.tsx`, `modal-demo.tsx`, `search-demo.tsx`) sind
clientseitige Demo-Trigger, die der Showcase für Komponenten mit echten
Interaktions-Handlern nutzt.

## Eine Komponente hinzufügen

1. `src/components/atoms/<name>.tsx` anlegen — semantische
   Vertragsklassen (`.name`, `.name-*`), nur Token-Variablen,
   `'use client'` nur wenn Interaktivität es erfordert.
2. Aus `src/components/atoms/index.ts` exportieren (Barrel `export *`).
3. Eine Fixture-Sektion in `component-showcase.tsx` ergänzen, damit sie
   in der Galerie erscheint.
4. Strukturelle Styles in `biti` `tokens/shell.css` unter dem
   Klassenpräfix der Komponente.
