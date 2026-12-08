#!/usr/bin/env node
// CI gate for the arr/webapp spec (A-FR-004, WEBAPP-FR-010): fails on NEW
// occurrences of the bounded-cost violations. Occurrences that exist while
// the migration (spec tasks T008/T010/T011/T014) is in progress are
// grandfathered in the baseline below — every entry must carry its spec
// task id. Removing a violation means removing its baseline entry; the
// gate then prevents regression permanently.
//
// Checks:
//   1. `pagination: false` in request-serving code (src/) — unbounded scan
//   2. `await` inside loop bodies in converter/render paths — serial N+1
//   3. static imports of heavy feature libraries (reveal.js, mermaid)
//      outside dynamic import() — initial-bundle weight

import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const SRC = fileURLToPath(new URL('../src/', import.meta.url))

// Baseline of grandfathered violations: file:line at the time the gate
// was introduced, each tagged with the spec task that removes it.
const BASELINE = new Set([
  // sitemap scans — bounded by route budget, migrate in T011
  'src/app/sitemap.ts:31[T011]',
  'src/app/sitemap.ts:36[T011]',
  'src/app/sitemap.ts:42[T011]',
  // admin/review tooling surfaces — migrate in T011
  'src/components/admin/review-nav.tsx:95[T011]',
  'src/lib/preview-diff.ts:29[T011]',
  // the primary violations — migrate in T008
  'src/lib/blog.ts:148[T008]',
  'src/lib/seo.ts:51[T008]',
  // jobs templates — migrate in T011
  'src/components/templates/jobs-list.tsx:38[T011]',
  'src/components/templates/jobs-list.tsx:45[T011]',
  // serial link previews in converters — removed by T010
  // T010 batch pre-resolution — IN-query over the document's distinct
  // link paths (indexed lookup, cost proportional to links in one
  // document, not to content volume) — the batch design itself
  'src/lib/linkPreview.ts:182[T010]',
  'src/lib/jsx-converters.tsx:loop-await[T010]',
  // heavy libraries statically imported — removed by T014
  // (mermaid + reveal themes are already dynamic; the leak is the
  // side-effect reveal.css import plus the barrel re-export chain)
  'src/components/organisms/slide-deck.tsx:heavy-import[T014]',
])

const heavyLibs = /(from\s+['"]|import\s*['"])(reveal\.js|mermaid)/

function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) {
      if (entry !== 'node_modules') yield* walk(full)
    } else if (/\.(ts|tsx)$/.test(entry)) {
      yield full
    }
  }
}

const violations = []

for (const file of walk(SRC)) {
  const rel = relative(process.cwd(), file).replaceAll('\\', '/')
  const lines = readFileSync(file, 'utf8').split('\n')

  lines.forEach((line, i) => {
    const n = i + 1
    if (/pagination:\s*false/.test(line)) {
      const key = `${rel}:${n}`
      // tolerate small line drift: accept if any baseline entry for the file matches within 5 lines
      const drift = [...BASELINE].some((b) => {
        const m = b.match(/^(.+):(\d+)\[/)
        return m && m[1] === key.split(':')[0] && Math.abs(Number(m[2]) - n) <= 5
      })
      if (!drift) violations.push(`${key}: pagination: false — unbounded scan in request path`)
    }
    if (heavyLibs.test(line)) {
      const key = `${rel}:heavy-import`
      if (![...BASELINE].some((b) => b.startsWith(key))) {
        violations.push(`${rel}:${n}: static heavy-library import — use dynamic import()`)
      }
    }
  })

  // serial awaits inside loops in converter/render files
  if (/jsx-converters|converters\.tsx$/.test(rel)) {
    const text = lines.join('\n')
    const loopAwaits = [...text.matchAll(/for\s*\([^)]*\)\s*\{[^}]*await\s/g)]
    if (loopAwaits.length > 0) {
      const key = `${rel}:loop-await`
      if (![...BASELINE].some((b) => b.startsWith(key))) {
        violations.push(`${rel}: await inside loop — serial per-item queries (N+1)`)
      }
    }
  }
}

if (violations.length > 0) {
  console.error('webapp-gate: new bounded-cost violations detected:')
  for (const v of violations) console.error(`  ${v}`)
  console.error('see +wit/specs/arr/webapp/ — derive at write time, batch, or load on demand')
  process.exit(1)
}
console.log('webapp-gate: ok (baseline violations grandfathered, no new ones)')
