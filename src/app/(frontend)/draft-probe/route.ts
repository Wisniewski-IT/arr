import { draftMode, headers } from 'next/headers'
import { NextResponse } from 'next/server'

import config from '@/payload.config'

import { isEditor } from '@/lib/review'
import { getPayload } from '@/lib/payload'

// GET /draft-probe?back=/route — the editor-bypass reconciliation of
// preview-confirm FR-001 with page-level caching (+wit/specs/arr/caching):
// editors MUST see drafts whenever logged in, but ISR serves cached pages
// regardless of cookies. The resolution is the framework's own mechanism:
// an editor session always carries the Draft Mode bypass cookie, which
// excludes their requests from every cache layer (draft-mode guide). The
// proxy redirects here once per session when it sees a payload-token
// without the bypass cookie; this handler performs the real auth check.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const back = searchParams.get('back') ?? '/'
  const normalized = back.replace(/\\/g, '/').replace(/[\t\r\n]/g, '')
  const target =
    normalized.startsWith('/') && !normalized.startsWith('//') ? normalized : '/'

  const reqHeaders = await headers()
  const payload = await getPayload({ config: await config })
  const { user } = await payload.auth({ headers: reqHeaders })

  const response = NextResponse.redirect(new URL(target, request.url))
  if (isEditor(user)) {
    const draft = await draftMode()
    draft.enable()
  } else {
    // not an editor (or expired session): mark the probe so the proxy does
    // not redirect-loop — the marker is session-scoped like the bypass
    // cookie, so a later login re-probes cleanly.
    response.cookies.set('editor-probe', 'none', { path: '/', sameSite: 'lax' })
  }
  return response
}
