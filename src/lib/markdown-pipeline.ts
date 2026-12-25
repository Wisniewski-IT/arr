import { APIError, type Payload, type RichTextField } from 'payload'
import {
  convertMarkdownToLexical,
  editorConfigFactory,
} from '@payloadcms/richtext-lexical'

import { applyMarkdownImageLayoutMarkers, normalizeMarkdownHtmlImages } from './markdown-html-media'
import { markdownImageInputErrorMessage } from './markdown-image-validation'
import { sanitizeMarkdownRawHtml } from './raw-html-sanitize'
import {
  applyHeadingAnchors,
  applyLinkAttributes,
  extractHeadingAnchors,
} from './markdownAttributes'

// Shared markdownRaw -> Lexical transform used by every collection exposing
// pushed markdown (pages/posts via hooks/markdownToContent, job sections via
// plugins/jobs/hooks/markdownSections). Pipeline order is load-bearing:
// sanitize raw HTML first, then resolve arr-managed images against media,
// then convert; layout markers, heading anchors and link attributes are
// applied to the resulting Lexical tree. Input validation runs before the
// field-presence check so an invalid push is rejected even on a
// misconfigured collection, matching the original hook ordering.
export const convertMarkdownFieldToLexical = async ({
  errorLabel,
  field,
  markdown,
  payload,
}: {
  errorLabel: string
  field: RichTextField | undefined
  markdown: string
  payload: Payload
}) => {
  const imageInputError = markdownImageInputErrorMessage(markdown)
  if (imageInputError) {
    throw new APIError(`Invalid ${errorLabel} image input: ${imageInputError}`, 400)
  }
  if (!field) return undefined
  const editorConfig = editorConfigFactory.fromField({ field })
  const normalizedMarkdown = await normalizeMarkdownHtmlImages(
    sanitizeMarkdownRawHtml(markdown),
    payload,
  )
  const { anchors, markdown: stripped } = extractHeadingAnchors(normalizedMarkdown)
  const content = convertMarkdownToLexical({
    editorConfig,
    markdown: stripped,
  })
  applyMarkdownImageLayoutMarkers(content)
  applyHeadingAnchors(content, anchors)
  applyLinkAttributes(content)
  return content
}
