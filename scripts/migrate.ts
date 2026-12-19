import config from '../src/payload.config'
import { getPayload } from 'payload'

import { writeAnimatedDerivatives } from '../src/lib/animated-derivatives'
import { writeLogoDerivatives } from '../src/lib/logo-derivatives'
import { backfillImageMetadata } from '../src/lib/image-metadata-backfill'
import { rebuildMediaVisibilityProjection } from '../src/lib/media-visibility'

const payload = await getPayload({ config })
await payload.db.migrate()

const projectionKey = 'media-visibility-projection:v1'
if (!(await payload.kv.has(projectionKey))) {
  const metadata = await backfillImageMetadata(payload)
  const result = await rebuildMediaVisibilityProjection(payload)
  const animated = await payload.find({
    collection: 'media',
    depth: 0,
    overrideAccess: true,
    pagination: false,
    where: { animationState: { equals: 'animated' } },
  })
  for (const media of animated.docs) {
    await writeAnimatedDerivatives(media)
  }
  const theme = await payload.findGlobal({
    slug: 'theme',
    depth: 0,
    overrideAccess: true,
  })
  const logoId = typeof theme.logo === 'number'
    ? theme.logo
    : typeof theme.logo === 'object' && theme.logo && 'id' in theme.logo
      ? theme.logo.id
      : undefined
  if (typeof logoId === 'number') {
    const logo = await payload.findByID({
      collection: 'media',
      depth: 0,
      id: logoId,
      overrideAccess: true,
    })
    await writeLogoDerivatives(logo)
  }
  await payload.kv.set(projectionKey, {
    rebuiltAt: new Date().toISOString(),
    metadata,
    result,
  })
}
process.exit(0)
