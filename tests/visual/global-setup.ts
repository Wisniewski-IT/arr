// Warmup pass: next dev compiles routes on first hit — a cold compile in the
// middle of a capture shows loading or unstyled states. Every inventoried
// page is fetched once before the first test starts. Plain HTTP, no browser.
import { PAGES } from './inventory'

export default async function globalSetup() {
  const base = process.env.BASE_URL || 'http://localhost:3000'
  for (const entry of PAGES) {
    try {
      await fetch(`${base}${entry.path}`, { redirect: 'follow' })
    } catch {
      // the spec itself reports unreachable pages with a clear error
    }
  }
}
