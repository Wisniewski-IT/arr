import { cookies } from 'next/headers'

import {
  CONSENT_COOKIE,
  parseConsent,
} from '@/lib/consent-shared'

export { ANALYTICS_CATEGORY, CONSENT_COOKIE, parseConsent } from '@/lib/consent-shared'

// True when the consent cookie already grants `category` — treated as
// no-consent on any parse failure (never emit trackers on doubt).
export async function hasConsent(category: string): Promise<boolean> {
  const jar = await cookies()
  return (
    parseConsent(jar.get(CONSENT_COOKIE)?.value)?.includes(category) ??
    false
  )
}
