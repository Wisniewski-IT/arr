import React from 'react'

import type { Media } from '@/payload-types'
import { logoImageDescriptor } from '@/lib/media'

import { Img } from './image'
import { Link } from './link'


export const SiteLogoImage = ({
  logo,
  siteName,
}: {
  logo: Media
  siteName: string
}) => {
  const image = logoImageDescriptor(logo)
  return image ? (
    <Img alt={logo.alt || siteName} className="site-logo" {...image} />
  ) : null
}

// Brand mark linking home — theme global logo, else the site name.
export const SiteLogo = ({
  logo,
  siteName,
}: {
  logo?: Media | null | number
  siteName: string
}) => (
  <Link className="site-name" href="/">
    {logo && typeof logo === 'object' ? (
      <SiteLogoImage logo={logo} siteName={siteName} />
    ) : (
      siteName
    )}
  </Link>
)
