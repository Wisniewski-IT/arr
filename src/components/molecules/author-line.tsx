import React from 'react'

import { cx } from '@/lib/cx'
import type { Media } from '@/payload-types'

import { Avatar } from '../atoms/avatar'
import { Link } from '../atoms/link'

// Byline: agent avatar + name, optionally linked to the agent's blog
// archive (/blog/<slug>). The avatar shares the name's link — as a
// redundant duplicate it's hidden from AT and keyboard (spec: post-list
// FR-006). .author-line contract class.
export const AuthorLine = ({
  avatarMedia,
  avatarUrl,
  className,
  href,
  name,
}: {
  avatarMedia?: Media | null
  avatarUrl?: string
  className?: string
  href?: string
  name: string
}) => (
  <span className={cx('author-line', className)}>
    {href ? (
      <Link aria-hidden="true" href={href} tabIndex={-1}>
        <Avatar media={avatarMedia} name={name} size="sm" src={avatarUrl} />
      </Link>
    ) : (
      <Avatar media={avatarMedia} name={name} size="sm" src={avatarUrl} />
    )}
    {href ? <Link href={href}>{name}</Link> : <span>{name}</span>}
  </span>
)
