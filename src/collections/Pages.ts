import type { CollectionConfig } from 'payload'

import {
  authenticated,
  editorOnly,
  publishedOrAuthenticated,
} from '../access/roles'
import { pagesEditor } from '../editor'
import { clampPublicFind } from '../hooks/clampPublicFind'
import { enforceEditorPublish } from '../hooks/enforceEditorPublish'
import { markdownToContent } from '../hooks/markdownToContent'
import { rebuildMediaVisibilityAfterChange, rebuildMediaVisibilityAfterDelete } from '../hooks/mediaVisibility'
import {
  resubmitSitemapAfterChange,
  resubmitSitemapAfterDelete,
} from '../hooks/resubmitSitemap'
import {
  invalidateDerivedAfterChange,
  invalidateDerivedAfterDelete,
  pagesDerivedTags,
} from '../hooks/invalidateDerived'

export const Pages: CollectionConfig = {
  slug: 'pages',
  admin: {
    useAsTitle: 'title',
    // opens the frontend draft preview (Draft Mode via /preview route handler)
    preview: (doc, { req }) =>
      `${req.origin}/preview?secret=${process.env.PREVIEW_SECRET}&path=${encodeURIComponent(String(doc.path ?? ''))}`,
  },
  versions: {
    drafts: true,
  },
  access: {
    read: publishedOrAuthenticated,
    create: authenticated,
    update: authenticated,
    delete: editorOnly,
  },
  hooks: {
    afterChange: [rebuildMediaVisibilityAfterChange, resubmitSitemapAfterChange, invalidateDerivedAfterChange(pagesDerivedTags, 'pages')],
    afterDelete: [rebuildMediaVisibilityAfterDelete, resubmitSitemapAfterDelete, invalidateDerivedAfterDelete(pagesDerivedTags, 'pages')],
    beforeOperation: [clampPublicFind],
    beforeValidate: [markdownToContent],
    beforeChange: [enforceEditorPublish],
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
    },
    {
      // full public route, e.g. /online-marketing/seo-agentur
      name: 'path',
      type: 'text',
      required: true,
      unique: true,
      validate: (value: unknown) =>
        typeof value === 'string' && /^[^\s<>&"']+$/.test(value)
          ? true
          : 'Path must not contain whitespace or markup characters',
    },
    {
      // markdown as pushed by the sync tool; converted to `content` on write
      name: 'markdownRaw',
      type: 'textarea',
    },
    {
      name: 'content',
      type: 'richText',
      editor: pagesEditor,
    },
    {
      // repository-relative path of the source file; upsert idempotency key
      name: 'sourcePath',
      type: 'text',
      unique: true,
      index: true,
    },
    {
      name: 'sourceRepo',
      type: 'text',
    },
    {
      // render template name resolved by the frontend registry; empty = default
      name: 'template',
      type: 'text',
    },
    {
      // HedgeDoc `slideOptions` front matter, verbatim — reveal.js config
      // consumed by the `slide` template (theme, transition, width, ...)
      name: 'slideOptions',
      type: 'json',
    },
    {
      name: 'meta',
      type: 'group',
      fields: [
        {
          name: 'title',
          type: 'text',
        },
        {
          name: 'description',
          type: 'textarea',
        },
        {
          // front matter `noindex: true` -> robots noindex + sitemap drop
          name: 'noindex',
          type: 'checkbox',
        },
      ],
    },
  ],
}
