import type {
  CollectionBeforeValidateHook,
  RichTextField,
} from 'payload'
import {
  convertMarkdownToLexical,
  editorConfigFactory,
} from '@payloadcms/richtext-lexical'

import { APIError } from 'payload'

import { applyMarkdownImageLayoutMarkers, normalizeMarkdownHtmlImages } from '../lib/markdown-html-media'
import { markdownImageInputErrorMessage } from '../lib/markdown-image-validation'
import { sanitizeMarkdownRawHtml } from '../lib/raw-html-sanitize'
import {
  applyHeadingAnchors,
  applyLinkAttributes,
  extractHeadingAnchors,
} from '../lib/markdownAttributes'

// Regenerates `content` (Lexical) from `markdownRaw` whenever markdown is sent
// and differs from the stored value. Updates without `markdownRaw` (or with an
// unchanged one) leave `content` untouched, so manual admin edits are kept.
// Applies to every collection exposing markdownRaw + content (pages, posts).
export const markdownToContent: CollectionBeforeValidateHook = async ({
  collection,
  data,
  operation,
  originalDoc,
  req,
}) => {
  const markdown = (data as { markdownRaw?: unknown } | undefined)?.markdownRaw

  if (typeof markdown !== 'string' || markdown.length === 0) {
    return data
  }
  if (
    operation === 'update' &&
    (originalDoc as { markdownRaw?: unknown } | undefined)?.markdownRaw ===
      markdown
  ) {
    return data
  }

  const imageInputError = markdownImageInputErrorMessage(markdown)
  if (imageInputError) {
    throw new APIError(`Invalid markdownRaw image input: ${imageInputError}`, 400)
  }

  const contentField = collection?.fields.find(
    (f): f is RichTextField =>
      'name' in f && f.name === 'content' && f.type === 'richText',
  )
  if (!contentField) {
    return data
  }
  const editorConfig = editorConfigFactory.fromField({ field: contentField })
  const normalizedMarkdown = await normalizeMarkdownHtmlImages(sanitizeMarkdownRawHtml(markdown), req.payload)
  const { anchors, markdown: stripped } = extractHeadingAnchors(normalizedMarkdown)
  const content = convertMarkdownToLexical({
    editorConfig,
    markdown: stripped,
  })
  applyMarkdownImageLayoutMarkers(content)
  applyHeadingAnchors(content, anchors)
  applyLinkAttributes(content)
  ;(data as { content?: unknown }).content = content
  return data
}
