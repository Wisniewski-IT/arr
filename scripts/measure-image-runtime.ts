import 'dotenv/config'

import crypto from 'node:crypto'

import fs from 'fs/promises'
import path from 'path'

import { getPayload } from 'payload'
import sharp from 'sharp'

import config from '../src/payload.config'
import type { Media } from '../src/payload-types'

const baseURL = (process.env.ARR_URL ?? 'http://localhost:3000').replace(/\/+$/, '')
const iterations = Math.max(1, Number(process.env.IMAGE_MEASURE_ITERATIONS ?? 5))
const width = Math.max(1, Number(process.env.IMAGE_MEASURE_WIDTH ?? 960))

const percentile95 = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)] ?? 0
}

const internalToken = crypto
  .createHash('sha256')
  .update(`${process.env.PAYLOAD_SECRET ?? ''}:arr-image-internal`)
  .digest('hex')

const timed = async (url: string) => {
  const started = performance.now()
  const response = await fetch(url, {
    cache: 'no-store',
    headers: { accept: 'image/avif,image/webp,image/jpeg', 'x-arr-image-internal': internalToken },
  })
  const bytes = (await response.arrayBuffer()).byteLength
  return {
    bytes,
    contentType: response.headers.get('content-type') ?? '',
    durationMs: performance.now() - started,
    status: response.status,
  }
}

const largePng = () =>
  sharp({
    create: {
      background: { alpha: 1, b: 128, g: 128, r: 128 },
      channels: 3,
      height: 1200,
      noise: { mean: 128, sigma: 100, type: 'gaussian' },
      width: 2000,
    },
  }).png({ compressionLevel: 0 }).toBuffer()

const cacheSnapshot = async (root: string) => {
  const entries: Record<string, { mtimeMs: number; size: number }> = {}
  const walk = async (directory: string): Promise<void> => {
    for (const entry of await fs.readdir(directory, { withFileTypes: true }).catch(() => [])) {
      const filePath = path.join(directory, entry.name)
      if (entry.isDirectory()) {
        await walk(filePath)
      } else if (entry.isFile()) {
        const stat = await fs.stat(filePath)
        entries[filePath] = { mtimeMs: stat.mtimeMs, size: stat.size }
      }
    }
  }
  await walk(root)
  return entries
}

const cacheDiff = (
  before: Record<string, { mtimeMs: number; size: number }>,
  after: Record<string, { mtimeMs: number; size: number }>,
) => ({
  added: Object.keys(after).filter((file) => !(file in before)).length,
  entries: Object.keys(after).length,
  rewritten: Object.keys(after).filter((file) =>
    before[file] && (
      before[file].mtimeMs !== after[file].mtimeMs ||
      before[file].size !== after[file].size
    ),
  ).length,
})


const runtimeOptimizerUrl = (media: Media) => {
  if (!media.url) throw new Error('measurement media has no URL')
  const source = new URL(media.url, baseURL)
  source.searchParams.set('v', media.sourceHash ?? `${media.id}:${media.updatedAt}`)
  const url = new URL('/_next/image', baseURL)
  url.searchParams.set('url', `${source.pathname}${source.search}`)
  url.searchParams.set('w', String(width))
  url.searchParams.set('q', '75')
  return url.toString()
}

const payload = await getPayload({ config: await config })
const created: number[] = []
const uploadLarge = async (input: Buffer, index: number) => {
  const name = `image-measure-${Date.now()}-${index}-${Math.random().toString(36).slice(2)}.png`
  const media = await payload.create({
    collection: 'media',
    data: {
      alt: 'Runtime measurement fixture',
      sourceHash: `measure-${Date.now()}-${index}-${Math.random()}`,
      sourcePath: `media/${name}`,
      sourceRepo: 'arr-runtime-measurement',
    },
    context: { skipStaticDerivativeGeneration: true },
    file: { data: input, mimetype: 'image/png', name, size: input.length },
    overrideAccess: true,
  }) as Media
  created.push(media.id)
  return media
}

const publishMeasurementMedia = async (media: Media[]) => {
  await Promise.all(media.map((item) => payload.update({
    collection: 'media',
    context: { mediaVisibilityProjection: true },
    data: { visibility: 'public' },
    id: item.id,
    overrideAccess: true,
  })))
  return media
}

try {
  const input = await largePng()
  const cold: number[] = []
  const warm: number[] = []
  const outcomes = []

  const devCacheRoot = path.resolve('.next/dev/cache/images')
  const cacheRoot = await fs.stat(devCacheRoot).then(() => devCacheRoot).catch(() => path.resolve('.next/cache/images'))
  const cacheBefore = await cacheSnapshot(cacheRoot)
  const coldMedia = await publishMeasurementMedia(await Promise.all(
    Array.from({ length: iterations }, (_, index) => uploadLarge(input, index)),
  ))
  const warmMedia = coldMedia[0]
  for (const media of coldMedia) {
    const result = await timed(runtimeOptimizerUrl(media))
    if (result.status !== 200) {
      throw new Error(`cold derivative failed with ${result.status}`)
    }
    cold.push(result.durationMs)
    outcomes.push({ bytes: result.bytes, contentType: result.contentType, phase: 'cold', width })
  }

  const cacheAfterCold = await cacheSnapshot(cacheRoot)
  if (!warmMedia) throw new Error('no measurement media created')
  for (let index = 0; index < Math.max(5, iterations * 2); index += 1) {
    const result = await timed(runtimeOptimizerUrl(warmMedia))
    if (result.status !== 200) {
      throw new Error(`warm derivative failed with ${result.status}`)
    }
    warm.push(result.durationMs)
    outcomes.push({ bytes: result.bytes, contentType: result.contentType, phase: 'warm', width })
  }

  const cacheAfterWarm = await cacheSnapshot(cacheRoot)
  const concurrentMedia = await publishMeasurementMedia(await Promise.all(
    Array.from({ length: 4 }, (_, index) => uploadLarge(input, iterations + index)),
  ))
  const concurrentStarted = performance.now()
  const concurrent = await Promise.all(concurrentMedia.map((media) => timed(runtimeOptimizerUrl(media))))
  const concurrentWallMs = performance.now() - concurrentStarted
  if (concurrent.some((result) => result.status !== 200)) {
    throw new Error('concurrent derivative measurement failed')
  }

  const report = {
    baseURL,
    byteOutcomes: outcomes,
    cache: {
      cold: cacheDiff(cacheBefore, cacheAfterCold),
      root: cacheRoot,
      warm: cacheDiff(cacheAfterCold, cacheAfterWarm),
    },
    coldP95Ms: percentile95(cold),
    coldSamplesMs: cold,
    concurrency: {
      individualMs: concurrent.map((result) => result.durationMs),
      wallMs: concurrentWallMs,
      workers: concurrent.length,
    },
    iterations,
    pass: percentile95(cold) <= 1000 && percentile95(warm) <= 100,
    sourceBytes: input.length,
    width,
    warmP95Ms: percentile95(warm),
    warmSamplesMs: warm,
  }
  const serialized = JSON.stringify(report, null, 2)
  await fs.mkdir('test-results', { recursive: true })
  await fs.writeFile('test-results/image-runtime-measurement.json', `${serialized}
`)
  console.log(serialized)
  process.exitCode = report.pass ? 0 : 2
} finally {
  for (const id of created) {
    await payload.delete({ collection: 'media', id, overrideAccess: true }).catch(() => undefined)
  }
  await payload.destroy()
}

process.exit(process.exitCode ?? 0)
