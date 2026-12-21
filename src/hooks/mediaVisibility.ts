import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  GlobalAfterChangeHook,
} from 'payload'
import type { PayloadRequest } from 'payload'

import { rebuildMediaVisibilityProjection } from '../lib/media-visibility'

let projectionQueue: Promise<void> = Promise.resolve()

const rebuild = async (req: PayloadRequest) => {
  if (req.context?.mediaVisibilityProjection) return
  const run = projectionQueue.then(() =>
    rebuildMediaVisibilityProjection(req.payload, req).then(() => undefined),
  )
  projectionQueue = run.catch(() => undefined)
  await run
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
