import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { Job } from '@/payload-types'

import { JobDetailTemplate } from '@/components/templates/job-detail'

describe('job detail JSON-LD', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('does not let job text terminate the script element', async () => {
    vi.stubEnv('SITE_URL', 'https://example.test')
    const job = {
      datePosted: '2026-12-01T00:00:00.000Z',
      id: 1,
      path: '/karriere/example',
      title: 'Example </script><script>alert(1)</script>',
    } as Job

    const html = renderToStaticMarkup(await JobDetailTemplate({ job }))

    const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)

    expect(match).not.toBeNull()
    expect(match?.[1]).not.toContain('<')
    expect(JSON.parse(match?.[1] ?? '').title).toBe(job.title)
  })
})
