import React from 'react'

import type { Page } from '@/payload-types'

import { StyleguideTemplate } from '@/components/templates/styleguide'

// Built-in styleguide sub-page — see ../page.tsx for why force-dynamic
// and nofollow. No content lookup: sub-pages are always template-only.
export const dynamic = 'force-dynamic'

export const metadata = {
  robots: { follow: false },
  title: 'Styleguide — Molecules',
}

export default async function StyleguideSectionPage() {
  return (
    <StyleguideTemplate
      page={{ title: 'Styleguide', content: null } as unknown as Page}
      renderBody={() => null}
      section="molecules"
    />
  )
}
