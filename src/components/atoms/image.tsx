import React from 'react'

import type { ResponsiveImageDescriptor } from '@/lib/media'

// Single <img> wrapper for Payload media URLs — lazy by default.
// next/image is deliberately not used (media ships via the Payload API,
// not the build); the eslint-disable lives here once.
export const Img = ({
  alt = '',
  sources,
  ...rest
}: React.ImgHTMLAttributes<HTMLImageElement> & {
  sources?: ResponsiveImageDescriptor['sources']
}) => {
  // eslint-disable-next-line @next/next/no-img-element
  const image = <img alt={alt} loading="lazy" {...rest} />
  if (!sources?.length) return image
  return (
    <picture>
      {sources.map((source) => (
        <source
          key={`${source.type ?? ''}:${source.media ?? ''}:${source.srcSet}`}
          media={source.media}
          sizes={source.sizes}
          srcSet={source.srcSet}
          type={source.type}
        />
      ))}
      {image}
    </picture>
  )
}
