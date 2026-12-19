import React from 'react'

import { stripMarkdownAttributes } from '@/lib/markdownAttributes'
import { resolveSlideMediaMarkdown } from '@/lib/slide-media'
import { asSlideOptions } from '@/lib/slides'

import { SlideDeck } from '@/components/organisms/slide-deck'

import type { TemplateProps } from './default'

// Renders a HedgeDoc slide document (front matter `type: slide`) as an
// embedded reveal.js deck; `markdownRaw` holds the slide body, the
// `slideOptions` field carries the deck config.
export const SlideTemplate = async ({ page }: TemplateProps) => (
  <article className="page" data-template="slide">
    <SlideDeck
      markdown={await resolveSlideMediaMarkdown(
        stripMarkdownAttributes(page.markdownRaw ?? ''),
        { slideWidth: Number(asSlideOptions(page.slideOptions)?.width) || 960 },
      )}
      options={asSlideOptions(page.slideOptions)}
    />
  </article>
)
