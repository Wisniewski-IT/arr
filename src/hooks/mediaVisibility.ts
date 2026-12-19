import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  GlobalAfterChangeHook,
} from 'payload'

import { rebuildMediaVisibilityProjection } from '../lib/media-visibility'

const rebuild = async (req: {
  context?: Record<string, unknown>
  payload: Parameters<typeof rebuildMediaVisibilityProjection>[0]
}) => {
  if (req.context?.mediaVisibilityProjection) return
  await rebuildMediaVisibilityProjection(req.payload)
}

export const rebuildMediaVisibilityAfterChange: CollectionAfterChangeHook = async ({
  doc,
  req,
}) => {
  await rebuild(req)
  return doc
}

export const rebuildMediaVisibilityAfterDelete: CollectionAfterDeleteHook = async ({
  doc,
  req,
}) => {
  await rebuild(req)
  return doc
}

export const rebuildMediaVisibilityAfterGlobalChange: GlobalAfterChangeHook = async ({
  global,
  req,
}) => {
  await rebuild(req)
  return global
}
