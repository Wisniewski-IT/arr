import type {
  DefaultNodeTypes,
  SerializedAutoLinkNode,
  SerializedBlockNode,
  SerializedHeadingNode,
  SerializedLinkNode,
  SerializedQuoteNode,
  SerializedTableCellNode,
  SerializedTableNode,
  SerializedTableRowNode,
  SerializedTextNode,
  SerializedUploadNode,
} from '@payloadcms/richtext-lexical'
import { RichText } from '@payloadcms/richtext-lexical/react'
import type {
  JSXConverterArgs,
  JSXConvertersFunction,
} from '@payloadcms/richtext-lexical/react'
import React from 'react'

import { getRequestDraft } from '@/lib/review'

import type { Media } from '@/payload-types'
import config from '@/payload.config'

import { getPayload } from '@/lib/payload'
import { Link } from '@/components/atoms/link'
import { Blockquote } from '@/components/atoms/text'
import { Figure } from '@/components/molecules/figure'
import { RichTooltip } from '@/components/organisms/rich-tooltip'
import { WitSpace, type WitSpaceAuthor, type WitSpaceProps } from '@/components/organisms/wit-space'
import { getAgents, getMediaBySourcePaths, mediaSourceKey } from '@/lib/blog'
import { fixedImageDescriptor, type FluidImageContext } from '@/lib/media'
import {
  collectPreviewHrefs,
  getLinkPreview,
  type LinkPreviewStore,
  warmLinkPreviews,
} from '@/lib/linkPreview'

// Heading nodes may carry an explicit anchor id (markdown `{#some-id}`,
// stamped by the markdownToContent hook — see lib/markdownAttributes.ts);
// rendered as the element id so /path#id fragment links can target it.
const HEADING_TAGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6'])

const FORMAT_BOLD = 1
const FORMAT_ITALIC = 1 << 1
const FORMAT_STRIKETHROUGH = 1 << 2
const FORMAT_UNDERLINE = 1 << 3
const FORMAT_CODE = 1 << 4
const FORMAT_SUBSCRIPT = 1 << 5
const FORMAT_SUPERSCRIPT = 1 << 6

type DiffTextNode = SerializedTextNode & {
  diffSegments?: { state?: 'added' | 'removed'; text: string }[]
}

const applyTextFormat = (format: number, content: React.ReactNode) => {
  let text = content
  if (format & FORMAT_BOLD) {
    text = <strong>{text}</strong>
  }
  if (format & FORMAT_ITALIC) {
    text = <em>{text}</em>
  }
  if (format & FORMAT_STRIKETHROUGH) {
    text = <span style={{ textDecoration: 'line-through' }}>{text}</span>
  }
  if (format & FORMAT_UNDERLINE) {
    text = <span style={{ textDecoration: 'underline' }}>{text}</span>
  }
  if (format & FORMAT_CODE) {
    text = <code>{text}</code>
  }
  if (format & FORMAT_SUBSCRIPT) {
    text = <sub>{text}</sub>
  }
  if (format & FORMAT_SUPERSCRIPT) {
    text = <sup>{text}</sup>
  }
  return text
}

const text = ({ node }: JSXConverterArgs<SerializedTextNode>) => {
  const segments = (node as DiffTextNode).diffSegments
  const content = Array.isArray(segments) ? (
    <>
      {segments.map((segment, index) =>
        segment.state === 'added' ? (
          <ins key={index}>{segment.text}</ins>
        ) : segment.state === 'removed' ? (
          <del key={index}>{segment.text}</del>
        ) : (
          <React.Fragment key={index}>{segment.text}</React.Fragment>
        ),
      )}
    </>
  ) : (
    node.text
  )
  return applyTextFormat(node.format, content)
}

const heading = ({
  node,
  nodesToJSX,
}: JSXConverterArgs<SerializedHeadingNode>) => {
  const children = nodesToJSX({ nodes: node.children })
  const Tag = HEADING_TAGS.has(node.tag) ? node.tag : 'h1'
  const { id } = node as SerializedHeadingNode & { id?: unknown }
  return <Tag {...(typeof id === 'string' && id ? { id } : {})}>{children}</Tag>
}

// Upload nodes hold the populated media document when depth > 0 (default).
const upload = (context: FluidImageContext = 'body-figure') => {
  const UploadNode = async ({ node }: { node: SerializedUploadNode }) => {
    const media = node.value as Media | number | undefined
    if (!media || typeof media !== 'object') {
      return null
    }
    const fields = (node as SerializedUploadNode & {
      fields?: {
        layoutWidth?: unknown
        variants?: { condition?: unknown; id?: unknown }[]
      }
    }).fields
    const displayWidth = typeof fields?.layoutWidth === 'number' && fields.layoutWidth > 0
      ? fields.layoutWidth
      : undefined
    const variantRefs = (fields?.variants ?? []).flatMap((variant) =>
      typeof variant?.id === 'number' && typeof variant?.condition === 'string'
        ? [{ condition: variant.condition, id: variant.id }]
        : [],
    )
    const payload = variantRefs.length ? await getPayload({ config: await config }) : undefined
    const variants = (
      await Promise.all(
        variantRefs.map(async (variant) => {
          try {
            const variantMedia = (await payload!.findByID({
              collection: 'media',
              depth: 0,
              id: variant.id,
              overrideAccess: true,
            })) as Media
            return [{ condition: variant.condition, media: variantMedia }]
          } catch {
            return []
          }
        }),
      )
    ).flat()
    return (
      <Figure
        context={context}
        displayWidth={displayWidth}
        media={media}
        variants={variants.length ? variants : undefined}
      />
    )
  }
  return UploadNode
}

// CodeBlock() from the pages editor serializes as a block node
// (blockType "Code").
const Code = ({
  node,
}: {
  node: SerializedBlockNode<{ code?: string; language?: string }>
}) => (
  <pre>
    <code data-language={node.fields?.language ?? undefined}>
      {node.fields?.code ?? ''}
    </code>
  </pre>
)

// witSpace block serializes its fields directly on the node
// (blockType "witSpace"); nulls fall back to the component defaults.
// `authors` rows hold agent slugs — resolved async against the
// structures doc (name/role/avatar → /blog/<slug> cards).
const WitSpaceScene = async ({
  node,
}: {
  node: SerializedBlockNode<{
    authors?: { agent?: null | string; face?: null | string; vert?: null | number }[]
    depth?: number
    maxTilt?: number
    size?: number
    weatherCondition?: WitSpaceProps['weatherCondition']
    weatherDaylight?: WitSpaceProps['weatherDaylight']
    weatherIntensity?: WitSpaceProps['weatherIntensity']
    weatherTemperature?: WitSpaceProps['weatherTemperature']
  }>
}) => {
  const rows = node.fields?.authors ?? []
  let authors: WitSpaceAuthor[] = []
  if (rows.length) {
    const draft = await getRequestDraft()
    const agents = await getAgents(draft)
    const rowAgents = rows.map((row) => ({
      agent: agents.find((a) => a.slug === row.agent),
      row,
    }))
    const mediaByPath = await getMediaBySourcePaths(
      rowAgents.flatMap(({ agent }) =>
        agent?.avatar
          ? [{ sourcePath: agent.avatar, sourceRepo: agent.avatarSourceRepo }]
          : [],
      ),
      draft,
    )
    authors = rowAgents
      .map(({ agent, row }): null | WitSpaceAuthor => {
        if (!agent || row.vert == null) {
          return null
        }
        const pictureMedia = agent.avatar
          ? mediaByPath.get(
              mediaSourceKey({ sourcePath: agent.avatar, sourceRepo: agent.avatarSourceRepo }),
            )
          : undefined
        return {
          face: row.face === 'near' || row.face === 'far' ? row.face : undefined,
          href: `/blog/${agent.slug}`,
          name: agent.name,
          picture: pictureMedia?.url ?? undefined,
          pictureImage: fixedImageDescriptor(pictureMedia, 'witspace-picture'),
          role: agent.role,
          vert: row.vert,
        }
      })
      .filter((a): a is WitSpaceAuthor => a !== null)
  }
  return (
    <WitSpace
      authors={authors}
      depth={node.fields?.depth ?? undefined}
      maxTilt={node.fields?.maxTilt ?? undefined}
      size={node.fields?.size ?? undefined}
      weatherCondition={node.fields?.weatherCondition ?? undefined}
      weatherDaylight={node.fields?.weatherDaylight ?? undefined}
      weatherIntensity={node.fields?.weatherIntensity ?? undefined}
      weatherTemperature={node.fields?.weatherTemperature ?? undefined}
    />
  )
}

// Quotes render through the Blockquote atom (.blockquote contract) —
// visually identical to the default element today, but the contract
// class is what token-driven theme styling hangs on.
const quote = ({
  node,
  nodesToJSX,
}: JSXConverterArgs<SerializedQuoteNode>) => (
  <Blockquote>{nodesToJSX({ nodes: node.children })}</Blockquote>
)

// Tables render through the token-driven .data-table contract. The
// default converter hardcodes inline border/padding styles on every
// cell — inline styles beat every theme rule, so content tables could
// never be token-styled. An explicit per-cell background color from the
// editor is author data and passes through.
const table = ({
  node,
  nodesToJSX,
}: JSXConverterArgs<SerializedTableNode>) => (
  <div className="data-table-wrap">
    <table className="data-table">
      <tbody>{nodesToJSX({ nodes: node.children })}</tbody>
    </table>
  </div>
)

const tablecell = ({
  node,
  nodesToJSX,
}: JSXConverterArgs<SerializedTableCellNode>) => {
  const Tag = node.headerState > 0 ? 'th' : 'td'
  return (
    <Tag
      colSpan={node.colSpan && node.colSpan > 1 ? node.colSpan : undefined}
      rowSpan={node.rowSpan && node.rowSpan > 1 ? node.rowSpan : undefined}
      style={
        node.backgroundColor
          ? { backgroundColor: node.backgroundColor }
          : undefined
      }
    >
      {nodesToJSX({ nodes: node.children })}
    </Tag>
  )
}

const tablerow = ({
  node,
  nodesToJSX,
}: JSXConverterArgs<SerializedTableRowNode>) => (
  <tr>{nodesToJSX({ nodes: node.children })}</tr>
)

// Rich-text links go through the Link atom, which implements the target
// policy (D08): absolute http(s) URLs open in a new tab, everything else
// in the same tab. `fields.target` (markdown `{target="…"}` override —
// lib/markdownAttributes.ts) beats both the atom's URL rule and the
// editor's newTab flag. `fields.preview` (markdown `{preview}` /
// `{preview="…"}`) wraps the link in a RichTooltip — `true` fetches the
// preview from the linked doc, a string is shown verbatim.
const link = async (
  {
    node,
    nodesToJSX,
  }: JSXConverterArgs<SerializedAutoLinkNode | SerializedLinkNode>,
  previewStore?: LinkPreviewStore,
) => {
  const children = nodesToJSX({ nodes: node.children })
  let href = node.fields.url ?? ''
  if ('linkType' in node.fields && node.fields.linkType === 'internal') {
    const doc = node.fields.doc?.value
    const path =
      doc && typeof doc === 'object' && 'path' in doc ? doc.path : null
    href = typeof path === 'string' && path ? `/${path.replace(/^\/+/, '')}` : ''
  }
  if (!href) {
    return children
  }
  const explicit = (node.fields as { target?: unknown }).target
  const targetProps =
    typeof explicit === 'string' && explicit
      ? {
          target: explicit,
          ...(explicit === '_blank' ? { rel: 'noopener noreferrer' } : {}),
        }
      : node.fields.newTab
        ? { rel: 'noopener noreferrer', target: '_blank' }
        : {}
  const anchor = (
    <Link href={href} {...targetProps}>
      {children}
    </Link>
  )
  const preview = (node.fields as { preview?: unknown }).preview
  if (typeof preview === 'string' && preview) {
    return <RichTooltip content={preview}>{anchor}</RichTooltip>
  }
  if (preview === true) {
    const found = await getLinkPreview(href, await getRequestDraft(), previewStore)
    if (found) {
      return (
        <RichTooltip content={found.text} headline={found.headline}>
          {anchor}
        </RichTooltip>
      )
    }
  }
  return anchor
}

// Converters are created per render: the factory closes over the batch
// preview store so the link converter resolves {preview} links without
// any per-link query. `jsxConverters` (no store) remains for call sites
// without batching — previews then resolve individually.
export const createJsxConverters = (
  previewStore?: LinkPreviewStore,
  uploadContext: FluidImageContext = 'body-figure',
): JSXConvertersFunction<DefaultNodeTypes> =>
  ({ defaultConverters }) => ({
    ...defaultConverters,
    heading,
    quote,
    table,
    tablecell,
    tablerow,
    text,
    upload: upload(uploadContext),
    autolink: (args) => link(args, previewStore),
    link: (args) => link(args, previewStore),
    blocks: { Code, witSpace: WitSpaceScene },
  })

export const jsxConverters: JSXConvertersFunction<DefaultNodeTypes> =
  createJsxConverters()

// Batched render entry (+wit/specs/arr/webapp T010): pre-scans the document
// for preview-enabled links and resolves all of them in at most two
// queries before the first node converts — round trips are independent of
// the number of {preview} links (A-SC-003). Render RichContent everywhere
// instead of bare RichText with jsxConverters.
export const RichContent = async ({
  data,
  uploadContext = 'body-figure',
}: {
  data: Parameters<typeof RichText>[0]['data']
  uploadContext?: FluidImageContext
}) => {
  const root = data as { root?: { children?: unknown[] } } | null | undefined
  const children = (root?.root?.children ?? []) as Parameters<
    typeof collectPreviewHrefs
  >[0]
  const hrefs = collectPreviewHrefs(children)
  const previewStore: LinkPreviewStore = new Map()
  if (hrefs.length) {
    await warmLinkPreviews(hrefs, await getRequestDraft(), previewStore)
  }
  return <RichText converters={createJsxConverters(previewStore, uploadContext)} data={data} />
}
