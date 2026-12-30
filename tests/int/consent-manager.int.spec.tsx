import { render, waitFor } from '@testing-library/react'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import { ConsentManager } from '@/components/organisms/consent-manager'

const run = vi.hoisted(() => vi.fn())

vi.mock('vanilla-cookieconsent', () => ({
  acceptedCategory: vi.fn(() => false),
  run,
}))

describe('ConsentManager privacy link', () => {
  it('escapes the configured privacy path before placing it in HTML strings', async () => {
    render(
      <ConsentManager
        gaId="G-TEST123"
        privacyPath={'/datenschutz"><script>alert(1)</script>'}
      />,
    )

    await waitFor(() => expect(run).toHaveBeenCalled())
    const config = run.mock.calls[0][0] as {
      language: { translations: { de: { consentModal: { description: string } } } }
    }
    const description = config.language.translations.de.consentModal.description

    expect(description).not.toContain('<script')
    expect(description).toContain('&quot;')
    expect(description).toContain('&lt;script')
  })
})
