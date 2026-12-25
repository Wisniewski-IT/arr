import type {
  CollectionBeforeValidateHook,
  RichTextField,
} from 'payload'

import { convertMarkdownFieldToLexical } from '../../../lib/markdown-pipeline'

// Multi-section variant of hooks/markdownToContent (spec
// +wit/specs/arr/jobs/, FR-002): jobs carry five rich-text sections, each
// fed by its own `<name>Raw` markdown field pushed by the pipeline. Same
// semantics as the original — regenerate only when the raw value changed.
export const markdownToSections = (
  pairs: [rawField: string, richField: string][],
): CollectionBeforeValidateHook =>
  async ({ collection, data, operation, originalDoc, req }) => {
    for (const [rawName, richName] of pairs) {
      const markdown = (data as Record<string, unknown> | undefined)?.[
        rawName
      ]

      if (typeof markdown !== 'string' || markdown.length === 0) {
        continue
      }
      if (
        operation === 'update' &&
        (originalDoc as Record<string, unknown> | undefined)?.[rawName] ===
          markdown
      ) {
        continue
      }

      const richField = collection?.fields.find(
        (f): f is RichTextField =>
          'name' in f && f.name === richName && f.type === 'richText',
      )
      const content = await convertMarkdownFieldToLexical({
        errorLabel: rawName,
        field: richField,
        markdown,
        payload: req.payload,
      })
      if (content !== undefined) {
        ;(data as Record<string, unknown>)[richName] = content
      }
    }
    return data
  }
