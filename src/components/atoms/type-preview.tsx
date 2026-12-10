import React from 'react'

import { cx } from '@/lib/cx'

// Typography token preview — renders sample text at a token's
// family/size/weight plus the token name. Design-doc atom.
export const TypePreview = ({
  as: Tag = 'span',
  className,
  family,
  lineHeight,
  sample = 'Sphinx of black quartz, judge my vow.',
  size,
  weight,
}: {
  as?: 'h3' | 'span'
  className?: string
  family?: string
  lineHeight?: string
  sample?: string
  size?: string
  weight?: string
}) => (
  <div className={cx('type-preview', className)}>
    <Tag
      className="type-preview-sample"
      style={{
        fontFamily: family ? `var(--${family})` : undefined,
        fontSize: size ? `calc(var(--${size}) * 1px)` : undefined,
        fontWeight: weight ? `var(--${weight})` : undefined,
        lineHeight: lineHeight ? `calc(var(--${lineHeight}) * 1px)` : undefined,
      }}
    >
      {sample}
    </Tag>
    <code className="type-preview-name">
      {[size, weight, lineHeight, family]
        .filter(Boolean)
        .map((t) => `--${t}`)
        .join(' ')}
    </code>
  </div>
)
