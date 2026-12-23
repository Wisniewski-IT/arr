
import React from 'react'

import { fetchStructureData } from '@/lib/structure-data'

import { CardGrid, type CardItem } from '../organisms/card'
import { LeadSection } from '../organisms/lead-section'
import type { TemplateProps } from './default'

type FeatureItem = {
  description?: string
  href?: string
  icon?: string
  title?: string
}

async function getFeatures(): Promise<CardItem[]> {
  return fetchStructureData<CardItem[]>(
    'features',
    (data) => {
      const items = (data as { items?: FeatureItem[] } | undefined)?.items
      return (items ?? [])
        .filter((item) => item.title)
        .map((item) => ({
          description: item.description,
          href: item.href,
          icon: item.icon as CardItem['icon'],
          title: item.title as string,
        }))
    },
    [],
  )
}

// Feature-grid layout — LeadSection (page title + meta description) +
// CardGrid fed by the `features` structure doc + markdown body.
// Convention mirrors `navigation`: structure name `features`.
export const FeaturesTemplate = async ({
  page,
  renderBody,
}: TemplateProps) => {
  const items = await getFeatures()
  return (
    <article className="page" data-template="features">
      <LeadSection
        lead={page.meta?.description ?? undefined}
        title={page.title}
      />
      <CardGrid items={items} />
      <div className="page-body">{renderBody(page.content)}</div>
    </article>
  )
}
