import { APIError, type GlobalConfig } from 'payload'

import { editorOrBot } from '../access/roles'
import { generateLogoDerivativesAfterThemeChange } from '../hooks/logoDerivatives'
import { rebuildMediaVisibilityAfterGlobalChange } from '../hooks/mediaVisibility'
import { validateImageRelationship } from '../lib/image-input'

// CSS never legitimately contains a closing tag; rejecting `</` here blocks
// the </style><script> breakout on the public render path.
const rejectMarkup = (value: unknown, name: string) => {
  if (typeof value === 'string' && value.includes('</')) {
    throw new APIError(`${name} must not contain markup`, 400)
  }
}

// Site styling as data: the compiled CSS from wit-tokens is pushed here via
// the API; the frontend injects it verbatim (selectors like `:root` and
// `[data-theme="dark"]` are part of the compiled output).
export const Theme: GlobalConfig = {
  slug: 'theme',
  access: {
    read: () => true,
    update: editorOrBot,
  },
  hooks: {
    afterChange: [generateLogoDerivativesAfterThemeChange, rebuildMediaVisibilityAfterGlobalChange],
    beforeValidate: [
      ({ data }) => {
        rejectMarkup(data?.cssLight, 'cssLight')
        rejectMarkup(data?.cssDark, 'cssDark')
        return data
      },
    ],
  },
  fields: [
    {
      // brand mark rendered in the site header; falls back to meta.siteName
      name: 'logo',
      type: 'upload',
      relationTo: 'media',
      validate: validateImageRelationship({ label: 'Site logo' }),
    },
    {
      // browser tab icon; rendered as <link rel="icon"> when set
      name: 'favicon',
      type: 'upload',
      relationTo: 'media',
      validate: validateImageRelationship({ allowIco: true, label: 'Favicon' }),
    },
    {
      // analytics ids pushed from site.yml `tracking:` — the frontend
      // injects the matching vendor script per key when set
      name: 'tracking',
      type: 'group',
      fields: [
        {
          // GA4/Google-Tag id (G-…, GT-…); loads gtag.js
          name: 'google',
          type: 'text',
        },
      ],
    },
    {
      // consent-banner config pushed from site.yml `consent:` — the
      // banner only renders when a consent-gated service is configured
      // (tracking.google today); see knowledge/decisions.md D12
      name: 'consent',
      type: 'group',
      fields: [
        {
          // path of the site's privacy page linked from the banner
          name: 'privacyPath',
          type: 'text',
          defaultValue: '/datenschutz',
        },
      ],
    },
    {
      name: 'cssLight',
      type: 'code',
      admin: {
        language: 'css',
      },
    },
    {
      name: 'cssDark',
      type: 'code',
      admin: {
        language: 'css',
      },
    },
    {
      name: 'meta',
      type: 'group',
      fields: [
        {
          name: 'siteName',
          type: 'text',
        },
        {
          // ISO code of the unprefixed default content tree (de/en);
          // translations live under /<lang>/… — drives <html lang> and
          // hreflang output; pushed from site.yml `lang:`
          name: 'lang',
          type: 'text',
        },
        {
          name: 'fontFamily',
          type: 'text',
        },
      ],
    },
  ],
}
