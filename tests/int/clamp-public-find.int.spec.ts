// @vitest-environment node
import { describe, expect, it } from 'vitest'

import { clampPublicFind } from '@/hooks/clampPublicFind'

// Direct contract tests for the anonymous-REST clamping control. The hook is
// a pure function over {args, operation, req}; Payload currently maps both
// find and findByID to hook operation 'read' (deprecated backward-compat
// mapping, slated to change in v4 — these tests pin today's contract).
const runHook = ({
  args = {},
  operation = 'read',
  payloadAPI = 'REST',
  user = null,
}: {
  args?: Record<string, unknown>
  operation?: string
  payloadAPI?: string
  user?: null | { role?: string }
}) =>
  clampPublicFind({
    args,
    operation,
    req: { payloadAPI, user },
  } as never) as Record<string, unknown>

describe('clampPublicFind', () => {
  it('clamps anonymous reads to paginated, capped, non-draft finds', () => {
    const result = runHook({ args: { draft: true, limit: 0, pagination: false } })
    expect(result).toMatchObject({ draft: false, limit: 50, pagination: true })
  })

  it('caps anonymous limits above the maximum', () => {
    expect(runHook({ args: { limit: 5000 } }).limit).toBe(50)
    expect(runHook({ args: { limit: -3 } }).limit).toBe(50)
    expect(runHook({ args: {} }).limit).toBe(50)
  })

  it('keeps anonymous limits inside the cap untouched', () => {
    expect(runHook({ args: { limit: 10 } }).limit).toBe(10)
    expect(runHook({ args: { limit: 50 } }).limit).toBe(50)
  })

  it('forces pagination on even when a limit inside the cap is given', () => {
    expect(runHook({ args: { limit: 10, pagination: false } }).pagination).toBe(true)
  })

  it('passes authenticated users through unchanged', () => {
    const args = { draft: true, limit: 0, pagination: false }
    const result = runHook({ args, user: { role: 'content-bot' } })
    expect(result).toMatchObject({ draft: true, limit: 0, pagination: false })
  })

  it('passes local API calls through unchanged', () => {
    const args = { draft: true, limit: 0, pagination: false }
    const result = runHook({ args, payloadAPI: 'local' })
    expect(result).toMatchObject({ draft: true, limit: 0, pagination: false })
  })

  it('does not touch non-read operations', () => {
    const args = { draft: true, limit: 0, pagination: false }
    const result = runHook({ args, operation: 'create' })
    expect(result).toMatchObject({ draft: true, limit: 0, pagination: false })
  })
})
