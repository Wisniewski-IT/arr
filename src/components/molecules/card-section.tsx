import React from 'react'

import { cx } from '@/lib/cx'
import type { ResponsiveImageDescriptor } from '@/lib/media'

import { type IconName } from '../atoms/icon'
import { Img } from '../atoms/image'
import { Link } from '../atoms/link'
import { Heading } from '../atoms/text'
import { IconBox } from './icon-box'

// Composable card parts — the `Card` organism builds on these;
// use them directly for custom card layouts.
export const CardHeader = ({
  className,
  href,
  icon,
  lead,
  subtext,
  title,
  titleId,
}: {
  className?: string
  href?: string
  icon?: IconName
  lead?: React.ReactNode
  subtext?: React.ReactNode
  title: string
  titleId?: string
}) => (
  <div className={cx('card-header', className)}>
    {lead ?? (icon ? <IconBox name={icon} /> : null)}
    <div>
      <Heading className="card-title" id={titleId} level={3}>
        {href ? (
          <Link className="card-headline-link" href={href}>
            {title}
          </Link>
        ) : (
          title
        )}
      </Heading>
      {subtext ? <p className="card-subtext">{subtext}</p> : null}
    </div>
  </div>
)

export const CardBody = ({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) => <div className={cx('card-body', className)}>{children}</div>

export const CardFooter = ({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) => <div className={cx('card-footer', className)}>{children}</div>

export const CardMedia = ({
  alt,
  href,
  image,
  src,
}: {
  alt: string
  href?: string
  image?: ResponsiveImageDescriptor
  src?: string
}) => {
  if (!image && !src) return null
  const img = (className?: string) => (
    <Img alt={alt} className={className} {...image} src={image?.src ?? src ?? ''} />
  )
  return href ? (
    <Link className="card-media" href={href}>
      {img()}
    </Link>
  ) : (
    img('card-media')
  )
}
