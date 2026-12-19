import fs from 'fs/promises'
import path from 'path'

import { expect, test } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config.js'
import type { Media, Page } from '../../src/payload-types'
import { login } from '../helpers/login'

const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
const baseURL = 'http://localhost:3000'
const sourceRepo = 'arr-media-access-e2e'

type PayloadInstance = Awaited<ReturnType<typeof getPayload>>

test.describe.configure({ mode: 'serial' })

test.describe('media visibility access lifecycle', () => {
  let payload: PayloadInstance
  let media: Media
  let pageDoc: Page
  const user = {
    email: `media-access-${suffix}@example.test`,
    password: 'your-password',
    role: 'editor' as const,
  }

  test.beforeAll(async () => {
    payload = await getPayload({ config })
    await payload.delete({ collection: 'media', overrideAccess: true, where: { sourceRepo: { equals: sourceRepo } } }).catch(() => undefined)
    await payload.delete({ collection: 'pages', overrideAccess: true, where: { sourceRepo: { equals: sourceRepo } } }).catch(() => undefined)
    await payload.delete({ collection: 'users', overrideAccess: true, where: { email: { equals: user.email } } }).catch(() => undefined)
    await payload.create({ collection: 'users', data: user, overrideAccess: true })

    const data = await fs.readFile(path.join('tests/fixtures/images', 'wide.jpg'))
    const name = `${suffix}-access-wide.jpg`
    media = await payload.create({
      collection: 'media',
      data: {
        alt: 'Protected access fixture',
        sourceHash: `access-${suffix}`,
        sourcePath: `media/${name}`,
        sourceRepo,
      },
      file: { data, mimetype: 'image/jpeg', name, size: data.length },
      overrideAccess: true,
    }) as Media
    pageDoc = await payload.create({
      collection: 'pages',
      data: {
        _status: 'draft',
        markdownRaw: `# Access fixture\n\n![media:${media.id}]()\n`,
        path: `/media-access-${suffix}`,
        slug: `media-access-${suffix}`,
        sourcePath: `media-access-${suffix}.md`,
        sourceRepo,
        title: 'Media access fixture',
      },
      overrideAccess: true,
    }) as Page
  })

  test.afterAll(async () => {
    await payload.delete({ collection: 'pages', overrideAccess: true, where: { sourceRepo: { equals: sourceRepo } } }).catch(() => undefined)
    await payload.delete({ collection: 'media', overrideAccess: true, where: { sourceRepo: { equals: sourceRepo } } }).catch(() => undefined)
    await payload.delete({ collection: 'users', overrideAccess: true, where: { email: { equals: user.email } } }).catch(() => undefined)
  })

  test('denies anonymous draft media, permits editor preview, publishes and revokes derivatives', async ({ page, request }) => {
    const originalPath = media.url!
    const derivativePath = `/image?id=${media.id}&w=480`

    const draftOriginal = await request.get(`${baseURL}${originalPath}`)
    expect([401, 403, 404]).toContain(draftOriginal.status())
    const draftDerivative = await request.get(`${baseURL}${derivativePath}`)
    expect(draftDerivative.status()).toBe(403)
    expect(draftDerivative.headers()['cache-control']).toBe('no-store')

    await login({ page, serverURL: baseURL, user })
    await page.goto(`${baseURL}${originalPath}`)
    await expect(page.locator('body')).not.toContainText('Forbidden')
    const editorDerivative = await page.request.get(`${baseURL}${derivativePath}`, {
      headers: { accept: 'image/avif,image/webp,image/jpeg' },
    })
    expect(editorDerivative.status()).toBe(200)
    expect(editorDerivative.headers()['cache-control']).toBe('no-store')

    await payload.update({
      collection: 'pages',
      data: { _status: 'published' },
      id: pageDoc.id,
      overrideAccess: true,
    })
    const publicOriginal = await request.get(`${baseURL}${originalPath}`)
    expect(publicOriginal.status()).toBe(200)
    const firstPublicDerivative = await request.get(`${baseURL}${derivativePath}`, {
      headers: { accept: 'image/avif,image/webp,image/jpeg' },
    })
    expect(firstPublicDerivative.status()).toBe(200)
    expect(firstPublicDerivative.headers()['cache-control']).toBe('public, max-age=3600, must-revalidate')
    const secondPublicDerivative = await request.get(`${baseURL}${derivativePath}`, {
      headers: { accept: 'image/avif,image/webp,image/jpeg' },
    })
    expect(secondPublicDerivative.status()).toBe(200)
    expect(secondPublicDerivative.headers()['cache-control']).toBe('public, max-age=3600, must-revalidate')

    await payload.update({
      collection: 'pages',
      data: { _status: 'draft' },
      id: pageDoc.id,
      overrideAccess: true,
    })
    const revokedDerivative = await request.get(`${baseURL}${derivativePath}`, {
      headers: { accept: 'image/avif,image/webp,image/jpeg' },
    })
    expect(revokedDerivative.status()).toBe(403)
    expect(revokedDerivative.headers()['cache-control']).toBe('no-store')
  })
})
