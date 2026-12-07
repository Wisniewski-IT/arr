// Instrumented Payload access — the funnel every request-serving data
// helper in src/lib/ goes through (webapp spec A-FR-003/WEBAPP-FR-009).
// All local-API round trips and transferred rows are counted in a
// per-request AsyncLocalStorage store when one is active (tests and
// measurement harnesses enter it via runWithMetrics); without an active
// store the pass-through cost is one property lookup per query.
import { AsyncLocalStorage } from 'node:async_hooks'

import { getPayload as getPayloadBase, type Payload } from 'payload'

export type QueryOperation = {
  collection: string
  op: string
  rows: number
}

export type QueryMetrics = {
  operations: QueryOperation[]
  roundTrips: number
  rows: number
}

const storage = new AsyncLocalStorage<QueryMetrics>()

export const queryMetrics = (): QueryMetrics | undefined => storage.getStore()

export const runWithMetrics = async <T>(
  fn: () => Promise<T>,
): Promise<{ metrics: QueryMetrics; result: T }> => {
  const metrics: QueryMetrics = { operations: [], roundTrips: 0, rows: 0 }
  const result = await storage.run(metrics, fn)
  return { metrics, result }
}

const rowCount = (result: unknown): number => {
  if (result == null || typeof result !== 'object') return 1
  const r = result as { docs?: unknown[]; totalDocs?: number }
  if (Array.isArray(r.docs)) return r.docs.length
  return 1
}

const COUNTED = new Set([
  'count',
  'find',
  'findByID',
  'findGlobal',
  'findVersions',
  'findVersionByID',
])

const instrument = (payload: Payload): Payload =>
  new Proxy(payload, {
    get(target, prop, receiver) {
      const value = Reflect.get(target, prop, receiver)
      if (typeof prop !== 'string' || !COUNTED.has(prop) || typeof value !== 'function') {
        return value
      }
      return async (...args: unknown[]) => {
        const result = await value.apply(target, args)
        const store = storage.getStore()
        if (store) {
          const rows = rowCount(result)
          const collection =
            typeof args[0] === 'object' && args[0] !== null && 'slug' in (args[0] as object)
              ? String((args[0] as { slug: unknown }).slug)
              : typeof args[0] === 'object' && args[0] !== null && 'collection' in (args[0] as object)
                ? String((args[0] as { collection: unknown }).collection)
                : 'unknown'
          store.roundTrips += 1
          store.rows += rows
          store.operations.push({ collection, op: prop, rows })
        }
        return result
      }
    },
  })

// Drop-in replacement for payload's getPayload: same signature, returns
// the instrumented instance. Data helpers import it from here instead of
// 'payload' — nothing else changes.
export const getPayload: typeof getPayloadBase = async (options) =>
  instrument(await getPayloadBase(options))
