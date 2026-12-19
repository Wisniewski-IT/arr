import fs from 'fs/promises'
import path from 'path'

import { getPayload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import config from '@/payload.config'
import type { Media, Page } from '@/payload-types'
import { fluidImageDescriptor } from '@/lib/media'

const suffix = `${Date.now()}-${Math.random().toString(36).slice(2)}`

describe('media visibility projection and draft parity', () => {
  let media: Media | undefined
  let page: Page | undefined
  let payload: Awaited<ReturnType<typeof getPayload>>

  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    const input = await fs.readFile(path.join('tests/fixtures/images', 'wide.jpg'))
    media = await payload.create({
      collection: 'media',
      data: {
        alt: 'Visibility fixture',
        sourcePath: `media/visibility-${suffix}.jpg`,
        sourceRepo: 'arr-test',
      },
      file: {
        data: input,
        mimetype: 'image/jpeg',
        name: `visibility-${suffix}.jpg`,
        size: input.length,
      },
      overrideAccess: true,
    }) as Media
  })

  afterAll(async () => {
    if (page?.id) {
      await payload.delete({ collection: 'pages', id: page.id, overrideAccess: true }).catch(() => undefined)
    }
    if (media?.id) {
      await payload.delete({ collection: 'media', id: media!.id, overrideAccess: true }).catch(() => undefined)
    }
  }, 30000)

  it('keeps draft-only media protected, publishes visibility with content and revokes it again', async () => {
    const draftPage = await payload.create({
      collection: 'pages',
      data: {
        _status: 'draft',
        markdownRaw: `# Visibility\n\n![media:${media!.id}]()\n`,
        path: `/visibility-${suffix}`,
        slug: `visibility-${suffix}`,
        sourcePath: `visibility-${suffix}.md`,
        title: 'Visibility fixture',
      },
      overrideAccess: true,
    }) as Page
    page = draftPage

    let projected = await payload.findByID({
      collection: 'media',
      depth: 0,
      id: media!.id,
      overrideAccess: true,
    }) as Media
    expect(projected.referenceState).toBe('draft-only')
    expect(projected.visibility).toBe('protected')
    const draftDescriptor = fluidImageDescriptor(projected as never, 'body-figure')
    expect(draftDescriptor?.srcSet).toContain(`/image?id=${media!.id}&w=`)


    await payload.update({
      collection: 'pages',
      id: draftPage.id,
      data: { _status: 'published' },
      overrideAccess: true,
    })
    projected = await payload.findByID({
      collection: 'media',
      depth: 0,
      id: media!.id,
      overrideAccess: true,
    }) as Media
    expect(projected.referenceState).toBe('published-visible')
    expect(projected.visibility).toBe('public')
    expect(fluidImageDescriptor(projected as never, 'body-figure')).toEqual(draftDescriptor)


    await payload.update({
      collection: 'pages',
      id: draftPage.id,
      data: { _status: 'draft' },
      overrideAccess: true,
    })
    projected = await payload.findByID({
      collection: 'media',
      depth: 0,
      id: media!.id,
      overrideAccess: true,
    }) as Media
    expect(projected.referenceState).toBe('draft-only')
    expect(projected.visibility).toBe('protected')
    await expect(payload.delete({
      collection: 'media',
      id: media!.id,
      overrideAccess: true,
    })).rejects.toThrow(/still referenced.*cannot be deleted/)

    await payload.delete({
      collection: 'pages',
      id: draftPage.id,
      overrideAccess: true,
    })
    page = undefined
    projected = await payload.findByID({
      collection: 'media',
      depth: 0,
      id: media!.id,
      overrideAccess: true,
    }) as Media
    expect(projected.referenceState).toBe('unreferenced')
    expect(projected.visibility).toBe('protected')
    await payload.delete({
      collection: 'media',
      id: media!.id,
      overrideAccess: true,
    })
    media = undefined
  })
})
