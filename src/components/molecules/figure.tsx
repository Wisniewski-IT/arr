import React from 'react'

import type { Media } from '@/payload-types'
import { fluidImageDescriptor, type FluidImageContext } from '@/lib/media'

import { Img } from '../atoms/image'

// figure/img/figcaption — used by the lexical upload converter.
export const Figure = ({
  context = 'body-figure',
  displayWidth,
  media,
  variants,
}: {
  context?: FluidImageContext
  displayWidth?: number
  media: Media
  variants?: { condition: string; media: Media }[]
}) => {
  const image = fluidImageDescriptor(media, context, { displayWidth, variants })
  if (!image) {
    return null
  }
  return (
    <figure>
      <Img alt={media.alt} {...image} />
      {media.caption ? <figcaption>{media.caption}</figcaption> : null}
    </figure>
  )
}
