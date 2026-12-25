import { defineConfig, devices } from '@playwright/test'

// Visual regression config — manual runs only, never part of test:e2e or CI.
// Self-contained: no repo imports, talks HTTP to the target site only.
// BASE_URL defaults to the devansible dev site.
export default defineConfig({
  testDir: '.',
  outputDir: './results',
  fullyParallel: true,
  forbidOnly: true,
  // the user-menu badge pill flips collapsed/expanded with hydration
  // timing — a known one-shot nondeterminism tolerated for now (see
  // HANDOFF.md); retries absorb it, everything else is deterministic
  retries: 1,
  workers: 2,
  timeout: 90000,
  reporter: [['html', { outputFolder: 'report', open: 'never' }], ['list']],
  globalSetup: './global-setup.ts',
  use: {
    navigationTimeout: 90000,
    // valid and honored at runtime (forwarded to the browser context) and
    // shown in the official docs, but missing from PlaywrightTestOptions in
    // the 1.58.2 type declarations — remove the suppression after an upgrade
    // @ts-expect-error — missing in the 1.58.2 typings, valid at runtime
    reducedMotion: 'reduce',
    baseURL: process.env.BASE_URL || 'http://localhost:3000',
    trace: 'off',
    screenshot: 'off',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], channel: 'chromium' },
    },
  ],
})
