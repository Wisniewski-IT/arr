import { invalidateDerivedAfterChange, invalidateDerivedAfterDelete } from './invalidateDerived'
import { rebuildMediaVisibilityAfterChange, rebuildMediaVisibilityAfterDelete } from './mediaVisibility'
import { resubmitSitemapAfterChange, resubmitSitemapAfterDelete } from './resubmitSitemap'

// Standard write-time wiring for published content collections (pages,
// posts, jobs): keep media visibility, the sitemap submission and the
// derived-read cache coherent on every publish/unpublish/delete. Hook
// order inside each array is load-bearing and identical across the
// consuming collections.
export const publishedContentHooks = (
  tags: string[],
  collection: 'jobs' | 'pages' | 'posts',
) => ({
  afterChange: [
    rebuildMediaVisibilityAfterChange,
    resubmitSitemapAfterChange,
    invalidateDerivedAfterChange(tags, collection),
  ],
  afterDelete: [
    rebuildMediaVisibilityAfterDelete,
    resubmitSitemapAfterDelete,
    invalidateDerivedAfterDelete(tags, collection),
  ],
})
