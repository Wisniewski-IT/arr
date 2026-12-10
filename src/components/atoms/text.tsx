import React from 'react'

import { cx } from '@/lib/cx'

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6

export const Heading = ({
  children,
  className,
  id,
  level = 2,
}: {
  children: React.ReactNode
  className?: string
  id?: string
  level?: HeadingLevel
}) => {
  const Tag = `h${level}` as 'h1'
  return (
    <Tag className={className} id={id}>
      {children}
    </Tag>
  )
}

export const Paragraph = ({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) => <p className={className}>{children}</p>

export const Lead = ({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) => <p className={cx('lead', className)}>{children}</p>

// Inline quotation — semantic <q> (.quote contract class); the browser
// supplies language-aware quotation marks. `cite` is the source URL in
// the HTML sense, not visible attribution.
export const Quote = ({
  children,
  cite,
  className,
}: {
  children: React.ReactNode
  cite?: string
  className?: string
}) => (
  <q cite={cite} className={cx('quote', className)}>
    {children}
  </q>
)

// Block quotation — semantic <blockquote> (.blockquote contract class),
// children are flow content (paragraphs, lists, …). Optional visible
// attribution renders as a footer per the HTML spec pattern.
export const Blockquote = ({
  children,
  cite,
  className,
}: {
  children: React.ReactNode
  cite?: React.ReactNode
  className?: string
}) => (
  <blockquote className={cx('blockquote', className)}>
    {children}
    {cite ? <footer className="blockquote-cite">{cite}</footer> : null}
  </blockquote>
)

// Pill variant — renders the .badge contract class.
export const Badge = ({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) => <span className={cx('badge', className)}>{children}</span>
