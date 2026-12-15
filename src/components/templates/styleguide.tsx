
import React from 'react'

import type { Media } from '@/payload-types'
import config from '@/payload.config'

import { Accordion } from '../molecules/accordion'
import { ColorSwatch } from '../atoms/color-swatch'
import { Heading } from '../atoms/text'
import { TypePreview } from '../atoms/type-preview'
import {
  ShowcaseAtoms,
  ShowcaseMolecules,
  ShowcaseOrganisms,
  showcaseTocItems,
} from '../component-showcase'
import { Link } from '../atoms/link'
import { TableOfContents } from '../molecules/table-of-contents'
import { RichTooltip } from '../organisms/rich-tooltip'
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
    label: 'Background fills',
    tokens: [
      'background-fill-background-fill-central',
      'background-fill-background-fill-heart',
      'background-fill-background-fill-inner',
      'background-fill-background-fill-middle',
      'background-fill-background-fill-outermost',
      'background-fill-background-fill-surface',
    ],
  },
  {
    label: 'Background strokes',
    tokens: [
      'background-stroke-background-stroke-central',
      'background-stroke-background-stroke-heart',
      'background-stroke-background-stroke-inner',
      'background-stroke-background-stroke-middle',
      'background-stroke-background-stroke-outermost',
      'background-stroke-background-stroke-surface',
    ],
  },
  {
    label: 'Component fills',
    tokens: [
      'component-fill-component-fill-dark',
      'component-fill-component-fill-dark-soft',
      'component-fill-component-fill-disabled',
      'component-fill-component-fill-light',
      'component-fill-component-fill-light-fixed',
      'component-fill-component-fill-negative',
      'component-fill-component-fill-negative-soft',
      'component-fill-component-fill-positive',
      'component-fill-component-fill-positive-sfot',
      'component-fill-component-fill-primary',
      'component-fill-component-fill-primary-soft',
      'component-fill-component-fill-secondary',
      'component-fill-component-fill-secondary-soft',
      'component-fill-component-fill-tertiary',
      'component-fill-component-fill-tertiary-soft',
      'component-fill-component-fill-warning',
      'component-fill-component-fill-warning-soft',
      'component-fill-component-reversed',
    ],
  },
  {
    label: 'Component hover',
    tokens: [
      'component-hover-component-hover-dark',
      'component-hover-component-hover-dark-soft',
      'component-hover-component-hover-gray',
      'component-hover-component-hover-light',
      'component-hover-component-hover-light-fixed',
      'component-hover-component-hover-negative',
      'component-hover-component-hover-negative-light',
      'component-hover-component-hover-negative-soft',
      'component-hover-component-hover-positive',
      'component-hover-component-hover-positive-light',
      'component-hover-component-hover-positive-soft',
      'component-hover-component-hover-primary',
      'component-hover-component-hover-primary-light',
      'component-hover-component-hover-primary-soft',
      'component-hover-component-hover-secondary',
      'component-hover-component-hover-secondary-light',
      'component-hover-component-hover-secondary-soft',
      'component-hover-component-hover-tertiary',
      'component-hover-component-hover-tertiary-light',
      'component-hover-component-hover-tertiary-soft',
      'component-hover-component-hover-warning',
      'component-hover-component-hover-warning-light',
      'component-hover-component-hover-warning-soft',
    ],
  },
  {
    label: 'Component strokes',
    tokens: [
      'component-stroke-component-stroke-dark',
      'component-stroke-component-stroke-dark-soft',
      'component-stroke-component-stroke-disabled',
      'component-stroke-component-stroke-light-fixed',
      'component-stroke-component-stroke-negative',
      'component-stroke-component-stroke-negative-soft',
      'component-stroke-component-stroke-positive',
      'component-stroke-component-stroke-positive-soft',
      'component-stroke-component-stroke-primary',
      'component-stroke-component-stroke-primary-soft',
      'component-stroke-component-stroke-secondary',
      'component-stroke-component-stroke-secondary-soft',
      'component-stroke-component-stroke-tertiary',
      'component-stroke-component-stroke-tertiary-soft',
      'component-stroke-component-stroke-warning',
      'component-stroke-component-stroke-warning-soft',
    ],
  },
  {
    label: 'Component text',
    tokens: [
      'component-text-component-text-dark',
      'component-text-component-text-dark-hover',
      'component-text-component-text-disabled',
      'component-text-component-text-gray',
      'component-text-component-text-gray-hover',
      'component-text-component-text-light',
      'component-text-component-text-light-fixed',
      'component-text-component-text-negative',
      'component-text-component-text-negative-hover',
      'component-text-component-text-positive',
      'component-text-component-text-positive-hover',
      'component-text-component-text-primary',
      'component-text-component-text-primary-hover',
      'component-text-component-text-secondary',
      'component-text-component-text-secondary-hover',
      'component-text-component-text-tertiary',
      'component-text-component-text-tertiary-hover',
      'component-text-component-text-warning',
      'component-text-component-text-warning-hover',
    ],
  },
  {
    label: 'Icon colors',
    tokens: [
      'icon-default-icon-dark',
      'icon-default-icon-disabled',
      'icon-default-icon-gray',
      'icon-default-icon-light-fixed',
      'icon-default-icon-negative',
      'icon-default-icon-positive',
      'icon-default-icon-primary',
      'icon-default-icon-secondary',
      'icon-default-icon-tertiary',
      'icon-default-icon-warning',
    ],
  },
  {
    label: 'Icon hover colors',
    tokens: [
      'icon-hover-icon-hover-dark',
      'icon-hover-icon-hover-gray',
      'icon-hover-icon-hover-negative',
      'icon-hover-icon-hover-positive',
      'icon-hover-icon-hover-primary',
      'icon-hover-icon-hover-secondary',
      'icon-hover-icon-hover-tertiary',
      'icon-hover-icon-hover-warning',
    ],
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

const TYPE_SIZES = [
  'typography-size-xs',
  'typography-size-sm',
  'typography-size-md',
  'typography-size-lg',
  'typography-size-lg-2x',
  'typography-size-lg-3x',
  'typography-size-lg-4x',
  'typography-size-lg-5x',
  'typography-size-lg-6x',
]

const TYPE_HEIGHTS = [
  'typography-height-2xs',
  'typography-height-xs',
  'typography-height-sm',
  'typography-height-md',
  'typography-height-lg',
  'typography-height-lg-3x',
  'typography-height-lg-4x',
  'typography-height-lg-5x',
  'typography-height-lg-6x',
]

const TYPE_WEIGHTS = [
  'typography-weight-light',
  'typography-weight-regular',
  'typography-weight-medium',
  'typography-weight-semi-bold',
]

const SPACING_TOKENS = [
  'padding-padding-null',
  'padding-padding-1px',
  'padding-padding-2px',
  'padding-padding-4px',
  'padding-padding-6px',
  'padding-padding-8px',
  'padding-padding-10px',
  'padding-padding-12px',
  'padding-padding-14px',
  'padding-padding-16px',
  'padding-padding-18px',
  'padding-padding-20px',
  'padding-padding-22px',
  'padding-padding-24px',
  'padding-padding-28px',
  'padding-padding-32px',
  'padding-padding-36px',
  'padding-padding-40px',
  'padding-padding-44px',
  'padding-padding-48px',
  'padding-padding-52px',
  'padding-padding-56px',
  'padding-padding-60px',
  'padding-padding-64px',
  'padding-padding-68px',
  'padding-padding-72px',
  'padding-padding-76px',
  'padding-padding-80px',
  'padding-padding-84px',
  'padding-padding-88px',
  'padding-padding-92px',
  'padding-padding-96px',
  'padding-padding-128px',
  'padding-padding-minus-one',
  'padding-padding-minus-10px',
  'padding-padding-minus-16px',
  'padding-padding-minus-24px',
]

const RADIUS_TOKENS = [
  'radius-radius-none',
  'radius-radius-xsm',
  'radius-radius-sm',
  'radius-radius-sm-2x',
  'radius-radius-sm-3x',
  'radius-radius-sm-4x',
  'radius-radius-md',
  'radius-radius-md-2x',
  'radius-radius-md-3x',
  'radius-radius-md-lg',
  'radius-radius-md-lg-2x',
  'radius-radius-md-lg-3x',
  'radius-radius-infinity',
]

const STROKE_TOKENS = [
  'stroke-stroke-null',
  'stroke-stroke-xsm',
  'stroke-stroke-sm',
  'stroke-stroke-md',
  'stroke-stroke-lg',
  'stroke-stroke-xl',
]

const SAMPLE_ASCII =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 1234567890'
const SAMPLE_CHARSET = 'Ää Öö Üü ß Áá Éé Íí Óó Úú Ææ Œœ Åå Øø'

export type StyleguideSection = 'atoms' | 'molecules' | 'organisms' | 'tokens'

const SECTION_TABS: { href: string; label: string; section: StyleguideSection }[] = [
  { href: '/styleguide', label: 'Tokens', section: 'tokens' },
  { href: '/styleguide/atoms', label: 'Atoms', section: 'atoms' },
  { href: '/styleguide/molecules', label: 'Molecules', section: 'molecules' },
  { href: '/styleguide/organisms', label: 'Organisms', section: 'organisms' },
]

const TOKEN_TOC_ITEMS = [
  { href: '#styleguide-tokens-colors', label: 'Colors' },
  { href: '#styleguide-tokens-typography', label: 'Typography' },
  { href: '#styleguide-tokens-spacing', label: 'Spacing & shape' },
] as const

// Per-site styleguide — renders the theme's color tokens, typography and
// core elements plus the component gallery. All values are CSS-var driven,
// so the page reflects whichever theme the site pushed. Demo template.
export const StyleguideTemplate = async ({
  page,
  renderBody,
  section = 'tokens',
}: TemplateProps & { section?: StyleguideSection }) => {
  let media: Media | null = null
  let themeCss = ''
  let siteName: string | undefined
  try {
    const payload = await getPayload({ config: await config })
    const theme = await payload.findGlobal({ slug: 'theme' })
    if (theme?.logo && typeof theme.logo === 'object') {
      media = theme.logo as Media
    }
    themeCss = typeof theme?.cssLight === 'string' ? theme.cssLight : ''
    siteName =
      typeof theme?.meta?.siteName === 'string'
        ? theme.meta.siteName
        : undefined
  } catch {
    media = null
  }

  // resolve the concrete font name behind a typeface token from the
  // pushed theme CSS (`--<token>: IBM Plex Sans`) — undefined when the
  // theme is unreadable or the token absent
  // last match wins — the pushed CSS may carry the same var more than
  // once (theme build plus later overrides), and CSS cascade semantics
  // give the last declaration precedence
  const fontName = (token: string) =>
    [
      ...themeCss.matchAll(
        new RegExp(`--${token}:\\s*([^;\\n]+)`, 'g'),
      ),
    ]
      .at(-1)?.[1]?.trim()

  const tocItems =
    section === 'tokens' ? [...TOKEN_TOC_ITEMS] : showcaseTocItems(section)
  const tocTitle = section === 'tokens' ? 'Token sections' : 'Components'

  return (
    <article className="page styleguide" data-template="styleguide">
      <TableOfContents
        className="styleguide-toc"
        items={tocItems}
        title={tocTitle}
      />
      <Heading level={1}>
        {siteName ? `Styleguide for: ${siteName}` : page.title}
      </Heading>
      <nav aria-label="Styleguide sections" className="tabs styleguide-tabs">
        <div className="tabs-list">
          {SECTION_TABS.map((tab) => (
            <Link
              aria-current={tab.section === section ? 'page' : undefined}
              className={
                tab.section === section
                  ? 'tabs-tab tabs-tab-active'
                  : 'tabs-tab'
              }
              href={tab.href}
              key={tab.section}
            >
              {tab.label}
            </Link>
          ))}
        </div>
      </nav>
      {renderBody(page.content)}

      {section === 'tokens' ? (
        <>
      <section
        className="styleguide-section styleguide-colors"
        id="styleguide-tokens-colors"
      >
        <Accordion
          items={[
            {
              content: (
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
              ),
              title: 'Colors',
            },
          ]}
        />
      </section>

      <section
        className="styleguide-section styleguide-typography"
        id="styleguide-tokens-typography"
      >
        <Accordion
          items={[
            {
              content: (
                <>
        <Accordion
          items={[
            {
              content: (
                <>
                  <Heading level={3}>A living document</Heading>
                  <p>
                    This styleguide is <strong>generated from the design
                    tokens</strong> of the site it runs on — nothing here is
                    a screenshot or a mockup. Every swatch, typeface and
                    component is rendered live, which means the page is
                    always <em>exactly</em> as current as the theme itself.
                  </p>
                  <p>
                    The demo site exists to make that tangible. It carries a
                    small but complete set of content — pages, articles,
                    jobs and structures — so the templates render{' '}
                    <RichTooltip
                      content="Four paragraphs of running text with two heading levels, inline formatting and every list type — rendered in the site typefaces."
                      headline="Text example"
                    >
                      <a href="#text-example">realistic results</a>
                    </RichTooltip>{' '}
                    instead of empty shells. When a token changes, the
                    change is visible here within one publish cycle.
                  </p>
                  <Heading level={4}>What the demo covers</Heading>
                  <p>
                    The component gallery below exercises every atom,
                    molecule and organism the template system provides. The
                    fixtures deliberately use <code>fragment</code> links and
                    neutral sample data, so exploring the page never
                    navigates away and never touches real content.
                  </p>
                  <ul>
                    <li>Color tokens, grouped by family</li>
                    <li>Typography specimens in the site typefaces</li>
                    <li>
                      Components from button to slide deck
                      <ul>
                        <li>atoms and molecules first</li>
                        <li>organisms last</li>
                      </ul>
                    </li>
                  </ul>
                  <Heading level={4}>How to read it</Heading>
                  <p>
                    Work through the sections in order, or jump straight to
                    the component gallery — both approaches work. Because
                    the same template serves every site, differences between
                    two installations are <strong>data, not code</strong>. If
                    you evaluate a theme change, the recommended sequence is:
                  </p>
                  <ol>
                    <li>Check the color families against the brand</li>
                    <li>Read the typography specimens at real sizes</li>
                    <li>Scan the components for contrast and spacing</li>
                  </ol>
                </>
              ),
              title: 'Text example',
            },
          ]}
        />
        <Accordion
          items={TYPEFACES.map((typeface) => {
            const font = fontName(typeface.family)
            return {
              content: (
                <>
                  <TypePreview
                    as={typeface.label === 'Heading' ? 'h3' : 'span'}
                    family={typeface.family}
                    sample={SAMPLE_ASCII}
                  />
                  <TypePreview
                    as={typeface.label === 'Heading' ? 'h3' : 'span'}
                    family={typeface.family}
                    sample={SAMPLE_CHARSET}
                  />
                </>
              ),
              title: font ? (
                <>
                  {typeface.label}
                  {' '}
                  <span className="styleguide-fontname">{font}</span>
                </>
              ) : (
                typeface.label
              ),
            }
          })}
        />

        <Accordion
          items={[
            {
              content: (
                <>
                  <Heading level={1}>Heading Level 1</Heading>
                  <Heading level={2}>Heading Level 2</Heading>
                  <Heading level={3}>Heading Level 3</Heading>
                  <Heading level={4}>Heading Level 4</Heading>
                  <Heading level={5}>Heading Level 5</Heading>
                  <Heading level={6}>Heading Level 6</Heading>
                </>
              ),
              title: 'Heading Levels',
            },
          ]}
        />

        <Accordion
          items={[
            {
              content: (
                <>
                  {TYPE_SIZES.map((token) => (
                    <TypePreview key={token} size={token} />
                  ))}
                </>
              ),
              title: 'Sizes',
            },
            {
              content: (
                <>
                  {TYPE_WEIGHTS.map((token) => (
                    <TypePreview key={token} weight={token} />
                  ))}
                </>
              ),
              title: 'Weights',
            },
            {
              content: (
                <>
                  {TYPE_HEIGHTS.map((token) => (
                    <TypePreview key={token} lineHeight={token} />
                  ))}
                </>
              ),
              title: 'Line heights',
            },
          ]}
        />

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

                </>
              ),
              title: 'Typography',
            },
          ]}
        />
      </section>

      <section
        className="styleguide-section styleguide-spacing"
        id="styleguide-tokens-spacing"
      >
        <Accordion
          items={[
            {
              content: (
        <Accordion
          items={[
            {
              content: (
                <>
                  {SPACING_TOKENS.map((token) => (
                    <div key={token}>
                      <div
                        className="styleguide-spacing-preview"
                        style={{ padding: `calc(var(--${token}) * 1px)` }}
                      >
                        <div className="styleguide-spacing-center" />
                      </div>
                      <code>--{token}</code>
                    </div>
                  ))}
                </>
              ),
              title: 'Spacing scale',
            },
            {
              content: (
                <>
                  {RADIUS_TOKENS.map((token) => (
                    <div key={token}>
                      <div
                        className="styleguide-radius-preview"
                        style={{ borderRadius: `calc(var(--${token}) * 1px)` }}
                      >
                        <div className="styleguide-spacing-center" />
                      </div>
                      <code>--{token}</code>
                    </div>
                  ))}
                </>
              ),
              title: 'Radius',
            },
            {
              content: (
                <>
                  {STROKE_TOKENS.map((token) => (
                    <div key={token}>
                      <div
                        className="styleguide-stroke-preview"
                        style={{ borderWidth: `calc(var(--${token}) * 1px)` }}
                      >
                        <div className="styleguide-spacing-center" />
                      </div>
                      <code>--{token}</code>
                    </div>
                  ))}
                </>
              ),
              title: 'Stroke widths',
            },
          ]}
        />
              ),
              title: 'Spacing & shape',
            },
          ]}
        />
      </section>
        </>
      ) : null}

      {section === 'atoms' ? (
        <section className="styleguide-section styleguide-components">
          <ShowcaseAtoms media={media} previews />
        </section>
      ) : null}
      {section === 'molecules' ? (
        <section className="styleguide-section styleguide-components">
          <ShowcaseMolecules media={media} previews />
        </section>
      ) : null}
      {section === 'organisms' ? (
        <section className="styleguide-section styleguide-components">
          <ShowcaseOrganisms media={media} previews />
        </section>
      ) : null}
    </article>
  )
}
