import type { CollectionConfig } from 'payload'

import { mediaRead } from '../access/media'
import { authenticated, editorOnly } from '../access/roles'

import { clampPublicFind } from '../hooks/clampPublicFind'
import { populateImageMetadata } from '../hooks/imageMetadata'
import { rebuildMediaVisibilityAfterChange, rebuildMediaVisibilityAfterDelete } from '../hooks/mediaVisibility'
import { protectedMediaFileHandler } from '../lib/protected-media-file'

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    read: mediaRead,
    create: authenticated,
    update: authenticated,
    delete: editorOnly,
  },
  hooks: {
    afterChange: [rebuildMediaVisibilityAfterChange],
    afterDelete: [rebuildMediaVisibilityAfterDelete],
    beforeChange: [populateImageMetadata],
    beforeOperation: [clampPublicFind],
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
  // Variants generated at upload so no render path ships full-size
  // originals: `logo` for header/footer marks, `avatar` for sm/lg
  // bylines + wit-space cards, `card` for post-card media, `content`
  // for figures/steps in page bodies, `hero` for page/lead heroes.
  upload: {
    handlers: [protectedMediaFileHandler],
    imageSizes: [
      { name: 'logo', width: 256, withoutEnlargement: true },
      { name: 'avatar', height: 128, position: 'centre', width: 128 },
      { name: 'card', width: 640, withoutEnlargement: true },
      { name: 'content', width: 960, withoutEnlargement: true },
      { name: 'hero', width: 1920, withoutEnlargement: true },
    ],
  },
}
