import type { CollectionAfterErrorHook } from 'payload'

// Error responses are the public boundary for denied protected originals.
// They must be uncacheable just like successful protected-media reads.
export const noStoreMediaError: CollectionAfterErrorHook = ({ req }) => {
  if (!req.responseHeaders) {
    req.responseHeaders = new Headers()
  }
  req.responseHeaders.set('Cache-Control', 'no-store')
}
