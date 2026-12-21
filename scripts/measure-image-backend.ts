import 'dotenv/config'

import fs from 'fs/promises'
import path from 'path'

import { getPayload } from 'payload'
import sharp from 'sharp'

import config from '../src/payload.config'
import type { Media } from '../src/payload-types'
import { staticFluidWidths } from '../src/lib/static-derivatives'

const baseURL = (process.env.ARR_URL ?? 'http://localhost:3000').replace(/\/+$/, '')
const iterations = Math.max(1, Number(process.env.IMAGE_MEASURE_ITERATIONS ?? 3))
const width = Math.max(1, Number(process.env.IMAGE_MEASURE_WIDTH ?? 960))

const percentile95 = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)] ?? 0
}

const timed = async (url: string) => {
  const started = performance.now()
  const response = await fetch(url, {
    cache: 'no-store',
    headers: { accept: 'image/avif,image/webp,image/jpeg' },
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

const derivativeFiles = async (media: Media) => {
  const root = path.resolve('media', '.arr-image-cache', String(media.id))
  let files = 0
  const walk = async (directory: string): Promise<void> => {
    for (const entry of await fs.readdir(directory, { withFileTypes: true }).catch(() => [])) {
      const filePath = path.join(directory, entry.name)
      if (entry.isDirectory()) await walk(filePath)
      else if (entry.isFile()) files += 1
    }
  }
  await walk(root)
  return files
}

const payload = await getPayload({ config: await config })
const created: number[] = []
const uploadLarge = async (input: Buffer, index: number) => {
  const name = `image-backend-measure-${Date.now()}-${index}-${Math.random().toString(36).slice(2)}.png`
  const started = performance.now()
  const media = await payload.create({
    collection: 'media',
    data: {
      alt: 'Backend measurement fixture',
      sourceHash: `backend-measure-${Date.now()}-${index}-${Math.random()}`,
      sourcePath: `media/${name}`,
      sourceRepo: 'arr-backend-measurement',
    },
    file: { data: input, mimetype: 'image/png', name, size: input.length },
    overrideAccess: true,
  }) as Media
  created.push(media.id)
  return {
    generationMs: performance.now() - started,
    media,
  }
}

try {
  const input = await largePng()
  const first: number[] = []
  const fixedRuntimeCold: Record<string, number[]> = { '32': [], '384': [] }
  const generation: number[] = []
  const warm: number[] = []
  const outcomes = []
  const uploaded = []
  const warmup = await uploadLarge(input, -1)
  for (let index = 0; index < iterations; index += 1) {
    uploaded.push(await uploadLarge(input, index))
  }
  for (const item of [warmup, ...uploaded]) {
    generation.push(item.generationMs)
    await payload.update({
      collection: 'media',
      context: { mediaVisibilityProjection: true },
      data: { visibility: 'public' },
      id: item.media.id,
      overrideAccess: true,
    })
  }

  await timed(`${baseURL}/image?id=0&w=${width}`).catch(() => undefined)
  for (const fixedWidth of [32, 384]) {
    await timed(`${baseURL}/image?id=${warmup.media.id}&w=${fixedWidth}`)
  }

  for (const item of uploaded) {
    for (const fixedWidth of [32, 384]) {
      const fixedResult = await timed(`${baseURL}/image?id=${item.media.id}&w=${fixedWidth}`)
      if (fixedResult.status !== 200) {
        throw new Error(`fixed runtime derivative response failed with ${fixedResult.status}`)
      }
      fixedRuntimeCold[String(fixedWidth)].push(fixedResult.durationMs)
    }
    const result = await timed(`${baseURL}/image?id=${item.media.id}&w=${width}`)
    if (result.status !== 200) {
      throw new Error(`first pre-generated derivative response failed with ${result.status}`)
    }
    first.push(result.durationMs)
    outcomes.push({
      bytes: result.bytes,
      contentType: result.contentType,
      derivativeFiles: await derivativeFiles(item.media),
      phase: 'first-after-pre-generation',
      width,
    })
  }

  const warmMedia = uploaded[0]?.media
  if (!warmMedia) throw new Error('no measurement media created')
  for (let index = 0; index < Math.max(5, iterations * 2); index += 1) {
    const result = await timed(`${baseURL}/image?id=${warmMedia.id}&w=${width}`)
    if (result.status !== 200) {
      throw new Error(`warm pre-generated derivative response failed with ${result.status}`)
    }
    warm.push(result.durationMs)
    outcomes.push({ bytes: result.bytes, contentType: result.contentType, phase: 'warm', width })
  }

  const expectedWidths = staticFluidWidths(warmMedia)
  const report = {
    backend: 'pre-generated static fluid width ladder; runtime transformation only for fixed utility widths',
    baseURL,
    byteOutcomes: outcomes,
    expectedFluidWidths: expectedWidths,
    codecMapping: 'contract q=75 maps to sharp AVIF quality 47 with effort 3, matching the installed Next.js optimizer; WebP and JPEG use codec quality 75',
    firstAfterPreGenerationP95Ms: percentile95(first),
    firstAfterPreGenerationSamplesMs: first,
    fixedRuntimeColdP95Ms: Object.fromEntries(Object.entries(fixedRuntimeCold).map(([key, values]) => [key, percentile95(values)])),
    fixedRuntimeColdSamplesMs: fixedRuntimeCold,
    initialization: 'one warmup media initializes the runtime transformation path before per-source cold measurements',
    iterations,
    pass: percentile95(first) <= 100 && percentile95(warm) <= 100 && Object.values(fixedRuntimeCold).every((values) => percentile95(values) <= 1000),
    preGenerationP95Ms: percentile95(generation),
    preGenerationSamplesMs: generation,
    sourceBytes: input.length,
    width,
    warmP95Ms: percentile95(warm),
    warmSamplesMs: warm,
  }
  const serialized = JSON.stringify(report, null, 2)
  await fs.mkdir('test-results', { recursive: true })
  await fs.writeFile('test-results/image-backend-measurement.json', `${serialized}\n`)
  console.log(serialized)
  process.exitCode = report.pass ? 0 : 2
} finally {
  for (const id of created) {
    await payload.delete({ collection: 'media', id, overrideAccess: true }).catch(() => undefined)
  }
  await payload.destroy()
}

process.exit(process.exitCode ?? 0)
