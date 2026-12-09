
import React from 'react'

import type { Media } from '@/payload-types'
import config from '@/payload.config'

import { Accordion } from '../molecules/accordion'
import { ColorSwatch } from '../atoms/color-swatch'
import { Heading } from '../atoms/text'
import { TypePreview } from '../atoms/type-preview'
import { ComponentShowcase } from '../component-showcase'
import type { TemplateProps } from './default'

// Token families as shipped by the biti wit theme build
// (biti/tokens/build/css/wit-light.css — names verified against the CSS).
import { getPayload } from '@/lib/payload'
const SCALE_STEPS = [
  '25',
  '50',
  '100',
  '200',
  '300',
  '400',
  '500-main',
  '600',
  '700',
  '800',
  '900',
]

const COLOR_FAMILIES: { label: string; tokens: string[] }[] = [
  {
    label: 'Brand primary',
    tokens: SCALE_STEPS.map((s) => `colors-brand-primary-primary-${s}`),
  },
  {
    label: 'Brand secondary',
    tokens: SCALE_STEPS.map((s) => `colors-brand-secondary-secondary-${s}`),
  },
  {
    label: 'Brand tertiary',
    tokens: SCALE_STEPS.map((s) => `colors-brand-tertiary-tertiary-${s}`),
  },
  {
    label: 'Feedback negative',
    tokens: SCALE_STEPS.map((s) => `colors-feedback-negative-negative-${s}`),
  },
  {
    label: 'Feedback positive',
    tokens: SCALE_STEPS.map((s) => `colors-feedback-positive-positive-${s}`),
  },
  {
    label: 'Feedback warning',
    tokens: SCALE_STEPS.map((s) => `colors-feedback-warning-warning-${s}`),
  },
  {
    label: 'Neutral black',
    // black deviates from the scale: 500 has no `-main`, 900 does
    tokens: [
      'colors-nutral-black-black-25',
      'colors-nutral-black-black-50',
      'colors-nutral-black-black-100',
      'colors-nutral-black-black-200',
      'colors-nutral-black-black-300',
      'colors-nutral-black-black-400',
      'colors-nutral-black-black-500',
      'colors-nutral-black-black-600',
      'colors-nutral-black-black-700',
      'colors-nutral-black-black-800',
      'colors-nutral-black-black-900-main',
    ],
  },
  {
    label: 'Neutral gray soft',
    tokens: SCALE_STEPS.map(
      (s) => `colors-nutral-gray-soft-gray-soft-${s}`,
    ),
  },
  {
    label: 'Neutral gray strong',
    tokens: SCALE_STEPS.map(
      (s) => `colors-nutral-gray-strong-dark-mode-gray-strong-${s}`,
    ),
  },
  {
    label: 'Neutral white',
    tokens: ['colors-nutral-white-white-main'],
  },
  {
    label: 'Typography colors',
    tokens: [
      'typography-body',
      'typography-body-light',
      'typography-body-soft',
      'typography-heading',
      'typography-heading-light',
      'typography-display',
      'typography-display-light',
    ],
  },
]

const TYPEFACES = [
  { label: 'Body', family: 'typography-typeface-change-font-here-body' },
  { label: 'Display', family: 'typography-typeface-change-font-here-display' },
  { label: 'Heading', family: 'typography-typeface-change-font-here-heading' },
]

const SAMPLE_ASCII =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 1234567890'
const SAMPLE_CHARSET = 'Ää Öö Üü ß Áá Éé Íí Óó Úú Ææ Œœ Åå Øø'

// Per-site styleguide — renders the theme's color tokens, typography and
// core elements plus the component gallery. All values are CSS-var driven,
// so the page reflects whichever theme the site pushed. Demo template.
export const StyleguideTemplate = async ({ page, renderBody }: TemplateProps) => {
  let media: Media | null = null
  try {
    const payload = await getPayload({ config: await config })
    const theme = await payload.findGlobal({ slug: 'theme' })
    if (theme?.logo && typeof theme.logo === 'object') {
      media = theme.logo as Media
    }
  } catch {
    media = null
  }

  return (
    <article className="page styleguide" data-template="styleguide">
      <Heading level={1}>{page.title}</Heading>
      {renderBody(page.content)}

      <section className="styleguide-section styleguide-colors">
        <Heading level={2}>Colors</Heading>
        <Accordion
          items={COLOR_FAMILIES.map((family) => {
            // the family's `-main` token is the representative swatch;
            // typography colors have none — their `-body` token is the
            // representative one; anything else falls back to first
            const main =
              family.tokens.find((t) => t.endsWith('-main')) ??
              family.tokens.find((t) => t.endsWith('-body')) ??
              family.tokens[0]
            return {
              content: (
                <div className="styleguide-swatch-grid">
                  {family.tokens.map((token) => (
                    <ColorSwatch key={token} token={token} />
                  ))}
                </div>
              ),
              title: (
                <span className="color-swatch">
                  <span
                    aria-hidden="true"
                    className="color-swatch-box"
                    style={{ background: `var(--${main})` }}
                  />
                  {family.label}
                </span>
              ),
            }
          })}
        />
      </section>

      <section className="styleguide-section styleguide-typography">
        <Heading level={2}>Typography</Heading>
        {TYPEFACES.map((typeface) => (
          <div className="styleguide-typeface" key={typeface.family}>
            <Heading level={3}>{typeface.label}</Heading>
            <TypePreview family={typeface.family} sample={SAMPLE_ASCII} />
            <TypePreview family={typeface.family} sample={SAMPLE_CHARSET} />
          </div>
        ))}

        <Heading level={3}>Headings</Heading>
        <Heading level={1}>Heading level 1</Heading>
        <Heading level={2}>Heading level 2</Heading>
        <Heading level={3}>Heading level 3</Heading>
        <Heading level={4}>Heading level 4</Heading>
        <Heading level={5}>Heading level 5</Heading>
        <Heading level={6}>Heading level 6</Heading>

        <Heading level={3}>Body text</Heading>
        <p>
          Body copy renders in the theme&apos;s body typeface with an{' '}
          <a href="#inline-link">inline link</a> inside the paragraph flow.
          The quick brown fox jumps over the lazy dog — sämtliche Ümläute
          und ß ligatures render natively.
        </p>

        <Heading level={3}>Preformatted</Heading>
        <pre>
          {'const theme = await payload.findGlobal({ slug: \'theme\' })\n'}
          {'// preformatted blocks use the mono typeface token'}
        </pre>

        <Heading level={3}>Lists</Heading>
        <ul>
          <li>Unordered list item one</li>
          <li>Unordered list item two</li>
          <li>Unordered list item three</li>
        </ul>
        <ol>
          <li>Ordered list item one</li>
          <li>Ordered list item two</li>
          <li>Ordered list item three</li>
        </ol>

        <Heading level={3}>Table</Heading>
        <table>
          <thead>
            <tr>
              <th>Token</th>
              <th>Role</th>
              <th>Example</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>primary</td>
              <td>brand accent</td>
              <td>links, buttons</td>
            </tr>
            <tr>
              <td>secondary</td>
              <td>supporting accent</td>
              <td>badges, highlights</td>
            </tr>
            <tr>
              <td>tertiary</td>
              <td>sparing accent</td>
              <td>illustrations</td>
            </tr>
          </tbody>
        </table>

        <Heading level={3}>Blockquote</Heading>
        <blockquote>
          <p>
            Design tokens are data, not code — the same template renders
            correctly for every site because each site pushes its own theme.
          </p>
        </blockquote>
      </section>

      <section className="styleguide-section styleguide-components">
        <Heading level={2}>Components</Heading>
        <ComponentShowcase media={media} />
      </section>
    </article>
  )
}
