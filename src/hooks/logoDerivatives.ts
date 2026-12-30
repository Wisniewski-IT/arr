import type {
  CollectionAfterChangeHook,
  GlobalAfterChangeHook,
  Payload,
} from 'payload'

import type { Media } from '@/payload-types'

import { writeLogoDerivatives } from '../lib/logo-derivatives'

const relationId = (value: unknown) => {
  if (typeof value === 'number') return value
  if (value && typeof value === 'object' && 'id' in value) {
    const id = (value as { id?: unknown }).id
    return typeof id === 'number' ? id : undefined
  }
  return undefined
}

const generateForMedia = async (media: Media, payload: Payload) => {
  try {
    await writeLogoDerivatives(media)
  } catch (error) {
    payload.logger.warn({
      err: error,
      msg: `Could not pre-generate logo derivatives for media ${media.id}`,
    })
  }
}

const generateForThemeLogo = async (payload: Payload, mediaId?: number) => {
  if (!mediaId) return
  try {
    const media = await payload.findByID({
      collection: 'media',
      depth: 0,
      id: mediaId,
      overrideAccess: true,
    }) as Media
    await generateForMedia(media, payload)
  } catch (error) {
    payload.logger.warn({
      err: error,
      msg: `Could not load theme logo media ${mediaId} for derivative generation`,
    })
  }
}

export const generateLogoDerivativesAfterMediaChange: CollectionAfterChangeHook = async ({
  doc,
  req,
}) => {
  if (req.context?.mediaVisibilityProjection) return doc
  try {
    const theme = await req.payload.findGlobal({
      slug: 'theme',
      depth: 0,
      overrideAccess: true,
    })
    if (relationId(theme.logo) === doc.id) {
      await generateForMedia(doc as Media, req.payload)
    }
  } catch (error) {
    req.payload.logger.warn({
      err: error,
      msg: `Could not check theme logo usage for media ${doc.id}`,
    })
  }
  return doc
}

export const generateLogoDerivativesAfterThemeChange: GlobalAfterChangeHook = async ({
  doc,
  req,
}) => {
  await generateForThemeLogo(req.payload, relationId((doc as { logo?: unknown }).logo))
  return doc
}
