---
sidebar_position: 3
---

# Tokens und Theming

## Token-Quellen

Design-Tokens liegen im `biti`-Submodule als DTCG-Quellen
(`$value`, `$type`, `$description`) unter `biti/tokens/src/<theme>/`.
Öffentliche Themes: `arr` und `wit` (weitere Themes existieren für den internen Gebrauch).

Zwei Ebenen (per `+wit/design/bestpractices/design-tokens.md`):

1. **Primitive** — rohe Paletten und Skalen (`color.gold.500`,
   `space.4`, `font-size.md`). Niemals direkt in Komponenten-CSS
   verwendet.
2. **Semantisch** — zweckbenannte Aliase, die Primitives referenzieren
   (`surface.base`, `text.primary`, `accent.base`). Komponenten nutzen
   ausschließlich diese. Eine Komponenten-Ebene entsteht nur, wenn eine
   Komponente einen Wert braucht, den kein semantisches Token ausdrückt.

Light und Dark sind zwei semantische Token-Sets über denselben
Primitives. CSS-Ausgabe ist `:root, [data-theme="light"] { … }` plus
`[data-theme="dark"] { … }` (nur Semantik). Token-Pfade sind
lower-case, punktgetrennt; CSS-Variablen sind der kebab-cased Pfad
(`--surface-base`, `--font-size-2xl`).

## Build

```sh
npm --prefix biti/tokens run preview   # Terrazzo-Build + Preview
```

Schreibt `biti/tokens/build/css/<theme>-light.css` und
`<theme>-dark.css` (generiert — niemals von Hand bearbeiten oder
committen). `shell.css` (gemeinsame Strukturregeln) und
`tokens/src/<theme>/shell.css` (theme-spezifische Regeln) werden an die
Ausgaben angehängt.

## Push auf eine Site

Das Root-Makefile kompiliert die Tokens und pusht sie über
`wit_pytools.payloadtools` in das `theme`-Global:

```sh
make theme SITE=witconsult.de   # THEME kommt aus sites/<site>/site.mk (Default: wit)
```

- `theme:` führt zuerst `tokens` aus, dann
  `payloadtools theme --css-light …/<theme>-light.css --css-dark …/<theme>-dark.css $(FONT_ARGS)`.
- Theme pro Site: `sites/<site>/site.mk` kann `THEME` überschreiben;
  der Default ist `wit`.
- Fonts: `FONT_ARGS_<theme>` lädt jede passende Datei aus den
  seo-wit-Font-Assets per `--font "Family=glob"` hoch — aus dem
  gemeinsamen `assets/fonts/`-Verzeichnis für die wit-theme-Sites und
  aus der site-lokalen Kopie für `manni.info`. `FONT_VARS_<theme>`
  übergibt `--font-var`-Overrides, die die Token-Schriftarten binden
  (`…-body`, `…-display`, `…-heading`). Die Themes `wit` und `manni`
  setzen **Outfit** für Display/Heading und **IBM Plex Sans** für Body;
  ihr Shell-CSS setzt Standardabsätze in **IBM Plex Serif**. `arr`
  nutzt Open Sans + Gentium Book Basic.

Die Docs-Site vendort ihre eigene Kopie der wit-Webfonts:
`npm --prefix docs run tokens` kopiert die Font-Dateien nach
`docs/src/css/fonts/` und frischt den vendorten Token-Snapshot in
`docs/src/css/tokens/` auf — die Docs-Site nutzt damit dieselben
Outfit-/IBM-Plex-Schnitte wie das publizierte `wit`-Theme.

## Das `theme`-Global

`src/globals/Theme.ts` — Site-Styling als Daten, per REST API gepusht:

| Feld | Zweck |
|---|---|
| `cssLight` / `cssDark` | kompiliertes Theme-CSS, wird verbatim injiziert (ein `beforeValidate`-Hook lehnt jeden Wert mit `</` ab) |
| `logo` | Brand-Mark im Site-Header |
| `favicon` | wird als `<link rel="icon">` ausgegeben, wenn gesetzt |
| `tracking.google` | GA4-/Google-Tag-ID — lädt `gtag.js` (consent-gated, D12) |
| `consent.privacyPath` | Datenschutz-Seite, verlinkt aus dem Consent-Banner |
| `meta.siteName` | Dokumenttitel + Header-Fallbacktext |
| `meta.lang` | ISO-Code des Standard-Content-Baums → `<html lang>` |
| `meta.fontFamily` | gepushte Font-Family-Metadaten |

`src/app/(frontend)/layout.tsx` lädt das Global und gibt
`cssLight`/`cssDark` als `<style>`-Tags im `<head>` aus (Selektoren wie
`:root` und `[data-theme="dark"]` sind Teil der kompilierten Ausgabe).

## Light-/Dark-Auflösung

- Die explizite Nutzerwahl liegt im localStorage-Key `arr.theme` als
  `light` oder `dark`; kein System-Sentinel wird persistiert.
- Fehlender oder ungültiger gespeicherter Wert → `prefers-color-scheme`
  folgen, inklusive Live-Änderungen.
- Ein `beforeInteractive`-Inline-Skript (`THEME_INIT` im Root-Layout)
  setzt `data-theme="dark"` auf `<html>` vor dem ersten Paint — kein
  Flackern.
- `ThemeToggle` (`src/components/atoms/theme-toggle.tsx`) rendert einen
  Icon-Button, der bis zur Hydration deaktiviert ist; die Aktivierung
  speichert den entgegengesetzten expliziten Modus, löscht eine etwaige
  Dev-Variante und dispatcht das `arr:theme-mode`-Event.

## Dev-only Theme-Varianten

`getThemeVariants()` (`theme-variants.ts`) liest jede
`biti/tokens/build/css/*-light|dark.css`-Datei (Verzeichnis per
`THEME_VARIANTS_DIR` überschreibbar), skopiert deren
`data-theme`-Selektoren auf ein `data-variant="<dateiname>"`-Attribut
und injiziert sie zuletzt, sodass sie gewinnen, solange sie gesetzt
sind. In Production ist die Liste leer.

`ThemeSwitcher` (`theme-switcher.tsx`) rendert eine Auswahl zum
Vorschaun jeder kompilierten Variante; die Wahl liegt unter dem
localStorage-Key `theme-variant` und wird über
`documentElement.dataset.variant` angewendet. Varianten gelten auf
jeder Seite — inklusive dem
[Component Showcase](components/atoms.md#live-vorschau).
