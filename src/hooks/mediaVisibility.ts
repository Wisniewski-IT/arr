import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  GlobalAfterChangeHook,
} from 'payload'
import type { PayloadRequest } from 'payload'

import { rebuildMediaVisibilityProjection } from '../lib/media-visibility'

const rebuild = async (req: PayloadRequest) => {
  if (req.context?.mediaVisibilityProjection) return
  await rebuildMediaVisibilityProjection(req.payload, req)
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
  doc,
  req,
}) => {
  await rebuild(req)
  return doc
}
