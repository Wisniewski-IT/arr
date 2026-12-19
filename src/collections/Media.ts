import type { CollectionConfig } from 'payload'

import { mediaRead } from '../access/media'
import { authenticated, editorOnly } from '../access/roles'

import { generateAnimatedDerivativesAfterChange } from '../hooks/animatedDerivatives'
import { clampPublicFind } from '../hooks/clampPublicFind'
import { generateLogoDerivativesAfterMediaChange } from '../hooks/logoDerivatives'
import { populateImageMetadata } from '../hooks/imageMetadata'
import { rebuildMediaVisibilityAfterChange, rebuildMediaVisibilityAfterDelete } from '../hooks/mediaVisibility'
import { protectedMediaFileHandler } from '../lib/protected-media-file'
import { protectReferencedMediaDelete } from '../hooks/protectReferencedMediaDelete'
import { cleanupMediaDerivativesAfterDelete, generateStaticDerivativesAfterChange } from '../hooks/staticDerivatives'
import { enforceMediaInputBoundary } from '../hooks/mediaInputBoundary'
import { noStoreMediaError } from '../hooks/noStoreMediaError'

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    read: mediaRead,
    create: authenticated,
    update: authenticated,
    delete: editorOnly,
  },
  hooks: {
    afterChange: [generateStaticDerivativesAfterChange, generateAnimatedDerivativesAfterChange, generateLogoDerivativesAfterMediaChange, rebuildMediaVisibilityAfterChange],
    afterDelete: [cleanupMediaDerivativesAfterDelete, rebuildMediaVisibilityAfterDelete],
    afterError: [noStoreMediaError],
    beforeChange: [populateImageMetadata],
    beforeDelete: [protectReferencedMediaDelete],
    beforeOperation: [clampPublicFind, enforceMediaInputBoundary],
  },
  fields: [
    {
      name: 'mediaKind',
      type: 'select',
      admin: { readOnly: true },
      defaultValue: 'non-image',
      index: true,
      options: [
        { label: 'Image', value: 'image' },
        { label: 'Non-image', value: 'non-image' },
      ],
    },
    {
      name: 'animationState',
      type: 'select',
      admin: { readOnly: true },
      defaultValue: 'unknown',
      index: true,
      options: [
        { label: 'Animated', value: 'animated' },
        { label: 'Static', value: 'static' },
        { label: 'Unknown', value: 'unknown' },
      ],
    },
    {
      name: 'hasAlpha',
      type: 'checkbox',
      admin: { readOnly: true },
    },
    {
      name: 'intrinsicWidth',
      type: 'number',
      admin: { readOnly: true },
    },
    {
      name: 'intrinsicHeight',
      type: 'number',
      admin: { readOnly: true },
    },
    {
      name: 'referenceState',
      type: 'select',
      admin: { readOnly: true },
      defaultValue: 'unreferenced',
      index: true,
      options: [
        { label: 'Unreferenced', value: 'unreferenced' },
        { label: 'Draft only', value: 'draft-only' },
        { label: 'Published visible', value: 'published-visible' },
      ],
    },
    {
      name: 'visibility',
      type: 'select',
      admin: { readOnly: true },
      defaultValue: 'protected',
      index: true,
      options: [
        { label: 'Public', value: 'public' },
        { label: 'Protected', value: 'protected' },
      ],
    },
    {
      name: 'alt',
      type: 'text',
      required: true,
    },
    {
      name: 'caption',
      type: 'text',
    },
    {
      // sha256 of the uploaded file, set by the sync tool for dedup
      name: 'sourceHash',
      type: 'text',
      index: true,
    },
    {
      // path of the file inside the content repository
      name: 'sourcePath',
      type: 'text',
      index: true,
    },
    {
      // name of the content repository the file was synced from; lets the
      // media mirror scope its delete pass to the repo it is syncing
      name: 'sourceRepo',
      type: 'text',
      index: true,
    },
  ],
  // Only the authoritative uploaded original is stored; browser-sized
  // variants are produced by the central `/image` derivative contract.
  upload: {
    handlers: [protectedMediaFileHandler],
    modifyResponseHeaders: ({ headers }) => {
      headers.set('Cache-Control', 'public, max-age=3600, must-revalidate')
      return headers
    },
  },
}
