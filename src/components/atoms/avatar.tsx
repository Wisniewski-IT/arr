import React from 'react'

import { cx } from '@/lib/cx'
import { fixedImageDescriptor, optimizeMediaUrl } from '@/lib/media'
import type { Media } from '@/payload-types'

import { Img } from './image'

// Rounded image/initials for a person or entity (.avatar contract class).
// Falls back to initials from `name` when no `src` is given.
export const Avatar = ({
  className,
  media,
  name,
  size,
  src,
}: {
  className?: string
  media?: Media | null
  name: string
  size?: 'lg' | 'sm'
  src?: string
}) => {
  const initials = name
    .split(/\s+/)
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase()
  const image = media
    ? fixedImageDescriptor(media, size === 'lg' ? 'avatar-lg' : size === 'sm' ? 'avatar-sm' : 'avatar-base')
    : undefined
  return (
    <span className={cx('avatar', size && `avatar-${size}`, className)}>
      {image ? (
        <Img alt={name} {...image} />
      ) : src ? (
        <Img
          alt={name}
          src={optimizeMediaUrl(src, size === 'lg' ? 128 : 64)}
        />
      ) : (
        initials
      )}
    </span>
  )
}
