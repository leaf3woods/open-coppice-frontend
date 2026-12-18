import type { ComponentPropsWithoutRef, ReactNode } from 'react'
import { cx } from './cx'

type DisclosureProps = ComponentPropsWithoutRef<'details'> & {
  label: ReactNode
}

export function Disclosure({
  children,
  className,
  label,
  ...props
}: DisclosureProps) {
  return (
    <details {...props} className={cx('oc-disclosure', className)}>
      <summary className="oc-disclosure__summary">{label}</summary>
      {children}
    </details>
  )
}
