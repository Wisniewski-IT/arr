import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Editor-bypass enforcement (+wit/specs/arr/caching, preview-confirm
// FR-001): page renders are ISR-cached for anonymous visitors, but an
// editor session MUST always see draft content. The framework mechanism
// is the Draft Mode bypass cookie — requests carrying it skip every cache
// layer. An editor who logs in via /admin does not automatically have it,
// so the first frontend request carrying a payload-token without the
// bypass cookie is redirected once through /draft-probe, which performs
// the real auth check and either enables Draft Mode (editor) or sets a
// session-scoped probe marker (anyone else — prevents redirect loops).
//
// Cookie presence is the only signal here — no validation in the proxy
// (per the proxy guide: optimistic checks only, no slow data access).
export function proxy(request: NextRequest) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return NextResponse.next()
  }
  const hasToken = request.cookies.has('payload-token')
  const hasBypass = request.cookies.has('__prerender_bypass')
  const probed = request.cookies.has('editor-probe')
  if (!hasToken || hasBypass || probed) {
    return NextResponse.next()
  }
  const back = request.nextUrl.pathname + request.nextUrl.search
  const url = request.nextUrl.clone()
  url.pathname = '/draft-probe'
  url.search = `?back=${encodeURIComponent(back)}`
  return NextResponse.redirect(url)
}

export const config = {
  matcher: [
    // frontend pages only — never the api, admin, preview/probe endpoints
    // themselves, media, docs assets or framework internals.
    '/((?!api|admin|draft-probe|preview|_next|docs|media|.*\..*).*)',
  ],
}
