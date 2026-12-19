import type { Access, Where } from 'payload'

export const mediaRead: Access = ({ isReadingStaticFile, req }) => {
  if (!isReadingStaticFile || req.user) return true
  const constraint: Where = {
    or: [
      { visibility: { equals: 'public' } },
      { mediaKind: { equals: 'non-image' } },
    ],
  }
  return constraint
}
