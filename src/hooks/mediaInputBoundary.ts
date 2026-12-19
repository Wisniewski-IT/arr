import type { CollectionBeforeOperationHook } from 'payload'

import { multipartContentLength, validateImageUploadInput } from '../lib/image-input'

// Upload-boundary validation for the shared media collection. Non-image
// assets pass through unchanged; image-like inputs must match the documented
// extension/MIME/byte contract before Payload generates derivatives. Derived
// media state is server-owned because public visibility is an access boundary.
const SERVER_OWNED_MEDIA_FIELDS = [
  'animationState',
  'hasAlpha',
  'intrinsicHeight',
  'intrinsicWidth',
  'mediaKind',
  'referenceState',
  'visibility',
]

export const enforceMediaInputBoundary: CollectionBeforeOperationHook = ({
  args,
  operation,
  req,
}) => {
  if (operation !== 'create' && operation !== 'update') {
    return args
  }
  const data = args && typeof args === 'object' && 'data' in args
    ? (args as { data?: Record<string, unknown> }).data
    : undefined
  if (!req.context?.mediaVisibilityProjection && data) {
    for (const field of SERVER_OWNED_MEDIA_FIELDS) delete data[field]
  }
  if (!req.file) {
    return args
  }
  const file = req.file
  const mediaKind = validateImageUploadInput({
    contentLength: multipartContentLength(req.headers),
    data: file.data ?? new Uint8Array(),
    filename: file.name,
    mimeType: file.mimetype,
  })
  if (data) data.mediaKind = mediaKind
  return args
}
