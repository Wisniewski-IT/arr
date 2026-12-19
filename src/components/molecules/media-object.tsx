import React from 'react'

import { cx } from '@/lib/cx'
import { fixedImageDescriptor } from '@/lib/media'
import type { Media } from '@/payload-types'

import { Img } from '../atoms/image'
import { Heading } from '../atoms/text'

// Media left + text block right — comment rows, profiles, product lines
// (.media-object* contract classes).
export const MediaObject = ({
  actions,
  children,
  className,
  media,
  mediaAlt = '',
  mediaSrc,
  title,
}: {
  actions?: React.ReactNode
  children: React.ReactNode
  className?: string
  media?: Media | null
  mediaAlt?: string
  mediaSrc?: string
  title?: string
}) => {
  const image = fixedImageDescriptor(media, 'media-object-media')
  return (
    <div className={cx('media-object', className)}>
      {image || mediaSrc ? (
        <Img
          alt={mediaAlt}
          className="media-object-media"
          {...image}
          src={image?.src ?? mediaSrc ?? ''}
        />
      ) : null}
      <div className="media-object-body">
        {title ? (
          <Heading className="media-object-title" level={3}>
            {title}
          </Heading>
        ) : null}
        {children}
        {actions ? <div className="media-object-actions">{actions}</div> : null}
      </div>
    </div>
  )
}
