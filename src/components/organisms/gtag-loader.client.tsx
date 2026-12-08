'use client'

import { useEffect } from 'react'

import { ANALYTICS_CATEGORY, CONSENT_COOKIE, parseConsent } from '@/lib/consent-shared'

// Client-side consent evaluation for gtag emission
// (+wit/specs/arr/caching): the server render must not read the consent
// cookie — doing so opts every page into dynamic rendering and defeats
// page-level caching. The HTML is therefore identical for all visitors
// and the consent decision happens in the browser, where the cookie is
// readable anyway. Privacy invariant unchanged: no gtag ever loads
// without consent — the check happens before any script injection, and
// the first-accept path in ConsentManager is unaffected.
export function GtagLoader({ gaId }: { gaId: string }) {
  useEffect(() => {
    const row = document.cookie
      .split('; ')
      .find((entry) => entry.startsWith(`${CONSENT_COOKIE}=`))
    const granted = parseConsent(row?.slice(row.indexOf('=') + 1))?.includes(ANALYTICS_CATEGORY)
    if (!granted || document.getElementById('gtag-src')) {
      return
    }
    const src = document.createElement('script')
    src.id = 'gtag-src'
    src.async = true
    src.src = `https://www.googletagmanager.com/gtag/js?id=${gaId}`
    document.head.appendChild(src)
    const init = document.createElement('script')
    init.id = 'gtag-init'
    init.textContent = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${gaId}')`
    document.head.appendChild(init)
  }, [gaId])
  return null
}
