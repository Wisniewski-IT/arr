import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'

import { pruneMediaDerivativeCache, writeStaticDerivatives } from '../lib/static-derivatives'

export const generateStaticDerivativesAfterChange: CollectionAfterChangeHook = async ({
  doc,
  req,
}) => {
  if (req.context?.mediaVisibilityProjection || req.context?.skipStaticDerivativeGeneration) return doc
  if (doc.animationState !== 'static') return doc
  try {
    await writeStaticDerivatives(doc)
  } catch (error) {
    req.payload.logger.warn({
      err: error,
      msg: `Could not pre-generate static fluid derivatives for media ${doc.id}`,
    })
  }
  return doc
}

export const cleanupMediaDerivativesAfterDelete: CollectionAfterDeleteHook = async ({
  doc,
  req,
}) => {
  try {
    await pruneMediaDerivativeCache(doc.id)
  } catch (error) {
    req.payload.logger.warn({
      err: error,
      msg: `Could not clean derivative cache for media ${doc.id}`,
    })
  }
  return doc
}
