import React, { useId } from 'react'

import { cx } from '@/lib/cx'
import { featureCardContext, fluidImageDescriptor, type FluidImageContext } from '@/lib/media'
import type { Media } from '@/payload-types'

import { Badge } from '../atoms/text'
import { Link } from '../atoms/link'
import { CardBody, CardFooter, CardHeader, CardMedia } from '../molecules/card-section'
import { Icon, type IconName } from '../atoms/icon'

export type CardItem = {
  badge?: string
  description?: string
  featured?: boolean
  href?: string
  icon?: IconName
  lead?: React.ReactNode
  media?: Media | null
  mediaAlt?: string
  mediaContext?: FluidImageContext
  mediaSrc?: string
  meta?: React.ReactNode
  subtitle?: React.ReactNode
  title: string
}

// Content/product card — CardHeader (icon + title) + optional media,
// badge, description and meta footer, built on the card-section
// molecules. Headline, body and media each link to the content, the body
// ends with a continue icon, and the card is labelled by its title.
// `.card` contract classes.
export const Card = ({
  badge,
  description,
  featured,
  href,
  icon,
  lead,
  media,
  mediaAlt,
  mediaContext,
  mediaSrc,
  meta,
  subtitle,
  title,
}: CardItem) => {
  const titleId = useId()
  const image = media
    ? fluidImageDescriptor(media, mediaContext ?? featureCardContext(1))
    : undefined
  const mediaSource = image?.src ?? mediaSrc
  return (
    <div aria-labelledby={titleId} className={cx('card', featured && 'featured')}>
      {mediaSource ? (
        <CardMedia
          alt={mediaAlt ?? media?.alt ?? title}
          href={href}
          image={image}
          src={mediaSrc}
        />
      ) : null}
      <CardHeader
        href={href}
        icon={icon}
        lead={lead}
        subtext={subtitle}
        title={title}
        titleId={titleId}
      />
      {description ? (
        <CardBody>
          {href ? (
            <Link className="card-body-link" href={href}>
              <p className="card-text">
                {description}
                <Icon className="card-continue" name="chevron-right" />
              </p>
            </Link>
          ) : (
            <p className="card-text">{description}</p>
          )}
        </CardBody>
      ) : null}
      {badge || meta ? (
        <CardFooter>
          {badge ? <Badge className="card-badge">{badge}</Badge> : null}
          {meta}
        </CardFooter>
      ) : null}
    </div>
  )
}

// Responsive card grid — auto-fits columns, .card-grid contract class.
export const CardGrid = ({
  children,
  className,
  items,
}: {
  children?: React.ReactNode
  className?: string
  items?: CardItem[]
}) => (
  <div className={cx('card-grid', className)}>
    {children ??
      items?.map((item) => (
        <Card
          key={item.title}
          {...item}
          mediaContext={item.mediaContext ?? featureCardContext(items.length)}
        />
      ))}
  </div>
)
