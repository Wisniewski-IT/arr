// Server/client-shared consent primitives — no next/headers import here
// so client components can evaluate the cookie browser-side
// (+wit/specs/arr/caching): a server-only module in the client bundle
// fails the build.
export const CONSENT_COOKIE = 'cc_cookie'
export const ANALYTICS_CATEGORY = 'analytics'

// vanilla-cookieconsent stores the visitor's choices in a first-party
// JSON cookie; the same object the lib writes client-side.
export const parseConsent = (raw: string | undefined) => {
  if (!raw) {
    return undefined
  }
  try {
    const value = JSON.parse(decodeURIComponent(raw)) as {
      categories?: unknown
    }
    return Array.isArray(value?.categories)
      ? (value.categories as string[])
      : undefined
  } catch {
    return undefined
  }
}
