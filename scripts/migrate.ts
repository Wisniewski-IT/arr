import config from '../src/payload.config'
import { getPayload } from 'payload'

import { backfillImageMetadata } from '../src/lib/image-metadata-backfill'
import { rebuildMediaVisibilityProjection } from '../src/lib/media-visibility'

const payload = await getPayload({ config })
await payload.db.migrate()

const projectionKey = 'media-visibility-projection:v1'
if (!(await payload.kv.has(projectionKey))) {
  const metadata = await backfillImageMetadata(payload)
  const result = await rebuildMediaVisibilityProjection(payload)
  await payload.kv.set(projectionKey, {
    rebuiltAt: new Date().toISOString(),
    metadata,
    result,
  })
}
process.exit(0)
