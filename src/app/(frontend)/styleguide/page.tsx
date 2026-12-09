import React from 'react'

import type { Page } from '@/payload-types'
import config from '@/payload.config'

import { StyleguideTemplate } from '@/components/templates/styleguide'
import { renderTemplate } from '@/components/templates/registry'
import { RichContent } from '@/lib/jsx-converters'
import { getPayload } from '@/lib/payload'
import { getRequestDraft } from '@/lib/review'

// Built-in per-site styleguide: every site serves /styleguide without
// needing a content page — all values are CSS-var driven, so the page
// always reflects the site's own pushed theme. A content page at
// /styleguide (template: styleguide, e.g. the demo content) still wins
// and supplies its intro markdown; without one the template renders
// with a synthetic title and no body.
//
// force-dynamic: static segments are prerendered at build time, when no
// database exists — the theme logo fixture would freeze empty. The page
// is low-traffic and cheap to render; correctness beats caching here.
export const dynamic = 'force-dynamic'

export const metadata = {
  robots: { follow: false },
  title: 'Styleguide',
}

export default async function StyleguidePage() {
  const draft = await getRequestDraft()
  const payload = await getPayload({ config: await config })
  const { docs } = await payload.find({
    collection: 'pages',
    draft,
    limit: 1,
    where: {
      ...(draft ? {} : { _status: { equals: 'published' } }),
      path: { equals: '/styleguide' },
    },
  })
  const doc = docs[0] as Page | undefined
  if (doc) {
    return renderTemplate(doc, (data) =>
      data ? <RichContent data={data} /> : null,
    )
  }
  return (
    <StyleguideTemplate
      page={{ title: 'Styleguide', content: null } as unknown as Page}
      renderBody={() => null}
    />
  )
}
