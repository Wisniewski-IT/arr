import React from 'react'

import { cx } from '@/lib/cx'

export const ComponentPreview = ({
  children,
  componentType,
  details,
  inline,
  name,
  variant = 'default',
}: {
  children: React.ReactNode
  componentType: 'Atom' | 'Molecule' | 'Organism'
  details?: string
  inline?: boolean
  name: string
  variant?: string
}) => {
  const content = (
    <>
      {children}
      <span className="rich-tooltip-content component-preview-content" role="tooltip">
        <span className="rich-tooltip-headline component-preview-title">
          {componentType}: {name} ({variant})
        </span>
        <span className="rich-tooltip-body component-preview-body">
          <code className="component-preview-styles">rendered contract classes</code>
          {details ? <span className="component-preview-details">{details}</span> : null}
        </span>
      </span>
    </>
  )
  const className = cx(
    'rich-tooltip',
    'component-preview',
    inline ? 'component-preview-inline' : 'component-preview-block',
  )

  return inline ? (
    <span className={className} data-component-preview="">
      {content}
    </span>
  ) : (
    <div className={className} data-component-preview="">
      {content}
    </div>
  )
}
