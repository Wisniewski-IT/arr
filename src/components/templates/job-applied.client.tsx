'use client'

import { useSearchParams } from 'next/navigation'
import { type ReactNode, Suspense } from 'react'

// Client-side applied-state resolution (+wit/specs/arr/caching): reading
// ?applied=1 on the server would opt every job detail render into dynamic
// rendering — the query param exists only on the post-submit redirect, so
// the decision moves to the client and the server render stays cacheable.
function AppliedOrFormInner({ children }: { children: ReactNode }) {
  const applied = useSearchParams().get('applied') === '1'
  if (applied) {
    return (
      <p className="job-detail__applied" role="status">
        Vielen Dank — Ihre Bewerbung ist eingegangen.
      </p>
    )
  }
  return children
}

export function JobAppliedOrForm({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={children}>
      <AppliedOrFormInner>{children}</AppliedOrFormInner>
    </Suspense>
  )
}
