'use client'

import React from 'react'

import { cx } from '@/lib/cx'

import { Icon, type IconName } from './icon'
import { Ripple } from './ripple'

export type IconButtonVariant = 'filled' | 'outlined' | 'standard' | 'tonal'

// M3 icon button — icon-only round action (.iconbtn* contract classes).
// `density="compact"` strips the padded touch target for dense chrome
// (header actions, carousel controls): no fixed size, the icon renders
// at the inherited font size. Compact targets sit below the WCAG 2.5.8
// 24px minimum — accepted trade-off for dense UI chrome (D16).
// `toggle` flips `aria-pressed` and the selected style on click;
// controlled via `selected`/`onSelectedChange` or uncontrolled via
// `defaultSelected`. Distinct from molecules/IconButton, which is a
// labeled .btn with a leading/trailing icon.
export const IconButton = ({
  'aria-label': ariaLabel,
  className,
  defaultSelected = false,
  density,
  icon,
  onClick,
  onSelectedChange,
  selected: selectedProp,
  size = 'md',
  toggle = false,
  variant = 'standard',
  ...rest
}: {
  'aria-label': string
  className?: string
  defaultSelected?: boolean
  density?: 'compact'
  icon: IconName
  onSelectedChange?: (selected: boolean) => void
  selected?: boolean
  size?: 'lg' | 'md' | 'sm'
  toggle?: boolean
  variant?: IconButtonVariant
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'>) => {
  const [uncontrolled, setUncontrolled] = React.useState(defaultSelected)
  const selected = selectedProp ?? uncontrolled

  return (
    <button
      aria-label={ariaLabel}
      aria-pressed={toggle ? selected : undefined}
      className={cx(
        'iconbtn',
        variant !== 'standard' && `iconbtn-${variant}`,
        size !== 'md' && `iconbtn-${size}`,
        density === 'compact' && 'iconbtn-compact',
        toggle && selected && 'iconbtn-on',
        className,
      )}
      onClick={(event) => {
        if (toggle) {
          if (selectedProp === undefined) {
            setUncontrolled(!selected)
          }
          onSelectedChange?.(!selected)
        }
        onClick?.(event)
      }}
      type="button"
      {...rest}
    >
      <Icon name={icon} />
      <Ripple />
    </button>
  )
}
