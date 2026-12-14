# Decision records — `arr`

*Session date: `2026-09-30`. Format per `+wit/common/conventions/decisions.md`; requirement levels per `+wit/common/specifications.md`.*

## Template source

- **D01 Initialised as a `development` project from the `+wit-wiki` templates** (init commit `812f4a1`, `2026-09-29`; pins `+wit-wiki` `e51e025`, `+wit-dev` `4b72ba5`, `+wit-common` `a0e89a1`). The copied files are point-in-time and owned by this project (wit-templates D03).
  - *2026-11-28 amendment*: `+wit-wiki`/`+wit-dev` are folded into `+wit` (wit-common D08); managed files were reconciled from `+wit/common/templates/common/` at `+wit` `8352366` via `scripts/update-from-templates.ps1`.

## Repository branching model

- **D02 `main` stays generic — site-specific implementation lives in dedicated branches** (alternatives: single-branch development with witconsult.de code on `main`; one repository per site). `main` must only contain site-agnostic application code. Implementation-specific content for a site (e.g. witconsult.de) is developed on a dedicated branch; only general code is merged to `main`. This keeps the image and codebase reusable for future Payload instances without site forks polluting the generic baseline.
- **D15 Human-led development may land directly on `main` in arr; agent contributions use the shared integration flow** (alternatives: strict `wip → work → main` for every change; abandoning the agent integration branches entirely). Owner decision 2026-12-11: direct-to-`main` development is intentional for the current human-led phase; agents may add fixes or content later through the shared branch/integration flow. Consequence: `work` and `wip` can lag during direct-`main` phases and must be reconciled before agent integration resumes; arr's automated versioning and image release workflow on `main` remains the release path.

## Content sync

- **D03 The content mapping file is named `.arrcontent.yml`, one per site directory inside a content repository** (alternatives: `.witcontent.yml`; a configurable filename or `--config` flag; one config at repository root). A fixed, app-specific name at the site root (`<repo>/<domain>/`) means every site targeting this app is recognised without per-repo filename configuration, and a multi-site vault carries one config per domain. The name ties the mapping contract to the `arr` app rather than the generic `witcontent`/`payloadtools` tool.
  - *2026-09-30 amendment*: routes derive literally from the directory path — no stripping and no override table; the filename is always `webtext*.md` and carries no status. Filename statuses (`locked`/`entwurf`) are unused for this site: every `webtext*.md` syncs as draft and the Payload draft review (D04) is the only gate.

## Review gate

- **D04 External communication passes a human review gate** (WIT convention: external sends need approval — `+wit/taxonomies/communication-channels.md`; alternatives: the bot publishes directly; a later `--publish` batch). All synced content arrives as draft via `?draft=true`; only `editor` users may set `_status: 'published'`, enforced server-side, not by convention. Publish state is the only data the content repo does not own.

## Site structure

- **D05 Site layout data lives in YAML files under `<site>/+structure/`, synced into a generic `structures` collection** (alternatives: a `navigation` global; hardcoded menu markup in the image; one collection per structure type). The filename stem becomes the document `name`; the parsed YAML lands verbatim in a `data` JSON field; upserts key on `name` (unique — file moves update `sourcePath` in place) and obey the same draft-only rules as pages (D04). New document kinds (`menu`, `navigation`, `footer`, `header`, …) need no schema or code changes — consumers interpret `data` per `name`. The frontend renders the header menu from `structures` doc `navigation` as `data.items[*].{label, path}`.

## Templates

- **D07 Page templates are data-selected, code-implemented** (alternatives: template composition as structure YAML; separate collections per page type). `pages.template` is a plain text field synced from content front matter / `Template:` lines via meta extraction; the frontend resolves the name against a renderer registry (default = the article layout). Implementations come from `biti-ui` (D06) once published — until then the registry holds the single default renderer and `data-template` on `<article>` is the theme-CSS hook.

## Theme delivery

- **D06 Theme CSS is built in a separate repository and pushed manually via `payloadtools theme`** (alternatives: theme repo as a submodule of the content repository; a published/deployable package; CI pushing directly to the instance). A separate clone keeps build tooling out of the content vault and the image site-agnostic; the manual push is reproducible and can later be replaced by CI without changing the `theme` global contract.
  - *2026-09-30 amendment*: theme/design assets live in the `biti-<slug>` repository family, shared by WIT Next.js applications (arr, einring). `biti-tokens` uses **Terrazzo** (DTCG-native, light/dark as token modes) producing `build/css/{light,dark}.css` — the exact artifacts pushed to `theme.cssLight`/`cssDark`. A sibling `biti-ui` repo holds shared React template/section components (npm package): consumers pin it at build time, so component updates ride the normal image release while token/CSS updates deploy via push without any rebuild.

## Content markup

*Session 2026-11-06.*

- **D08 Link target policy — absolute `http(s)` URLs open in a new tab, everything else (relative paths, fragments, other schemes) stays in the same tab** (alternatives: all links in the same tab; every link decided individually via the editor's `newTab` flag; all external domains except own-domain absolutes). A single predictable rule keeps content free of per-link markup noise; it is implemented once in the `Link` atom (`^https?://` → `target="_blank" rel="noopener noreferrer"`, otherwise `next/link`). Authors may override per link with `{target="…"}` directly after the link (`_blank`, `_self`, `_parent`, `_top` — see D09).
- **D09 Kramdown/Pandoc attribute syntax for markdown extensions: `## T {#id}` for heading anchors, `[t](u){target="…"}` for link target overrides** (alternatives: HTML in markdown; custom shortcodes; auto-slugged heading ids). Explicit ids stay stable when heading text is edited (umlauts, „und", punctuation) — a slugger's output would not; one attribute idiom keeps authored links readable and learnable. The `markdownToContent` hook stamps anchors as `id` on heading nodes and targets as `fields.target` on link nodes; the JSX converters render them. Only `{target="_blank|_self|_parent|_top"}` is consumed — invalid values stay visible so typos surface in the draft preview.

## SEO

*Session 2026-11-10.*

- **D10 Publish events resubmit the sitemap via the Search Console API `sitemaps.submit`** (alternatives: robots.txt `Sitemap:` + `<lastmod>` alone — already the baseline, but silent and on Google's cadence; the retired unauthenticated ping endpoint, dead since 2023). A service account registered as a user on the SC property PUTs `<base>/sitemap.xml`, debounced on writes that touch a document which is or was published; env-gated (`GSC_*`) so the image stays site-agnostic (D02). Reason: owner decision — faster pickup of published changes on the arr sites, and the submission makes the sitemap visible in the GSC report.
- **D13 Canonical/hreflang output derives the language tree from path prefixes; the default language is `theme.meta.lang` pushed from `site.yml` `lang:`** (alternatives: Payload localization plugin — changes the content model and the whole sync contract, oversized for two languages; `<html lang>`/canonical only on the server path — layouts see no route params, so the lang correction on `/<lang>/` routes needs the `beforeInteractive` script). `rel=canonical`, `og:url` and `languages`/`x-default` alternates are emitted on every page/post/blog archive; a sibling translation is listed only when a published doc exists at the mirrored path (blog archives additionally require matching posts — empty archives 404). Canonical output uses `NEXT_PUBLIC_SERVER_URL` (deploy-time canonical host) ahead of forwarded-host, so alias requests still emit apex URLs. Reason: owner handoff 2026-11-22 — GSC showed alias hosts serving duplicates without canonicals, and `lang="de"` was hardcoded while w1t.org's root tree is English.
- **D14 Indexable surface is curated: `meta.noindex` on docs plus unconditional noindex on blog archives** (alternatives: noindex only via content front matter — leaves every thin route indexable forever; robots.txt `Disallow` — blocks crawling without removing indexed URLs, the wrong tool for exclusion; removing archive routes — breaks navigation). `pages`/`posts` carry a `meta.noindex` checkbox synced from front matter `noindex: true`; flagged docs emit `robots { index: false }` and leave `sitemap.xml`. `/blog` archives (index, author, `kategorie`, `tag` — and `/<lang>/blog` mirrors) are navigation, not search inventory: unconditional `robots noindex` in `generateMetadata` and no sitemap entries. Posts stay public and in feeds — the flag is indexation control, not access control. Reason: owner handoff 2026-11-22 — w1t.org sat in "crawled/discovered — currently not indexed" with ~200 workdiary dailies dominating the sitemap on a zero-authority domain; shrinking the indexable surface to substantive pages is the fix.

## Analytics & tracking

- **D11 Analytics ids are site config on the `theme` global (`tracking` group), pushed from `site.yml` `tracking:`** (alternatives: a dedicated `site` global — duplicates the site-config role `theme` already serves for siteName/logo/favicon; a `structures` doc — works but bypasses the established site.yml → theme contract; env vars — would bake per-site ids into deployment config). The frontend injects `gtag.js` only when `tracking.google` validates as a tag id; a consent layer (TDDDG/DSGVO) is deliberately not part of the mechanism — whether and when tracking loads is a per-site owner decision. Reason: owner decision — one config channel for all per-site ids, extensible to further providers as `tracking.<vendor>` keys.
- **D12 Consent gating uses `vanilla-cookieconsent` v3 with a hard opt-in gate** (alternatives: Klaro — SCSS-compile-time theming, slower maintenance; tarteaucitron — strong iframe placeholders and service catalog but script-tag-era integration and CSS-file theming; Google Consent Mode v2 — the tag transmits before consent, contested under TDDDG). The banner renders only when at least one consent-gated service is configured (`tracking.google` in v1); "Cookie-Einstellungen" is auto-appended to the footer; texts ship bundled `de`/`en` in the image (per-site `consent.texts.*` overrides deferred); `cc_cookie` keeps the 182-day default at root path; withdrawing consent reloads the page. Config rides the `site.yml` `consent:` → `theme.consent` pipeline like `tracking:` (D11); a server-side consent record is deliberately parked until legally required. Reason: owner decision 2026-11-10 — vanilla config object plus CSS-variable theming matches the contract-class/token model, and the hard gate is the defensible TDDDG reading. Plan: `+wit/development/plans/consent/2026-11-10_plan-cookie-consent.md`.

## Structure

- **D10 `arr` keeps no repo-owned taxonomies** (alternatives: adopt `+wit/taxonomies/seo-site-structure.md` here; define a page-type taxonomy in `structure/taxonomies/`). Content and its classification live in the content repositories (`obs-seo-witconsult`), where `seo-site-structure.md` applies; `arr` only renders by `pages.template` (D07). `structure/taxonomies/` holds the template only.

## Security

- **D16 Secret scanning uses the Betterleaks v1.10.1 CLI, pinned and checksum-verified, with arr as the WIT pilot** (alternatives: Gitleaks — mature but feature-frozen and its organization GitHub Action needs a license key; Betterleaks v2 RC — not stable; GitHub push protection alone — does not cover local/self-hosted workflows or all generic patterns). Owner decision 2026-12-14: local pre-commit scans cover the staged diff rather than the working tree because ignored `.env` files may legitimately contain local secrets; CI scans the full arr history on every push. Historical intentional local/test findings are accepted only as commit-specific fingerprints in `.betterleaksignore`; live credential validation stays disabled and raw scan reports are never committed because they contain matched values.
  - *2026-12-14 amendment*: CI scanning is GitHub-only for the arr pilot. GitLab CI coverage is deferred and tracked in `+wit/+team/handoff/2026-12-14-gitlab-secret-scanning_handoff.md`; do not reactivate arr's stale `.gitlab-ci.yml` for this unless arr itself migrates back to GitLab.

## Backlog (not decided, parked)

- `<idea discussed but deliberately not decided>`.
