import type { CollectionAfterChangeHook } from 'payload'

import { writeAnimatedDerivatives } from '../lib/animated-derivatives'

export const generateAnimatedDerivativesAfterChange: CollectionAfterChangeHook = async ({
  doc,
  req,
}) => {
  if (req.context?.mediaVisibilityProjection) return doc
  if (doc.animationState !== 'animated') return doc
  try {
    await writeAnimatedDerivatives(doc)
  } catch (error) {
    req.payload.logger.warn({
      err: error,
      msg: `Could not pre-generate animated derivatives for media ${doc.id}`,
    })
  }
  return doc
}
