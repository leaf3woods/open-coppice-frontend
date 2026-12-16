import type { ReactNode } from 'react'
import { cx } from './cx'
export function Tag({
  children,
  tone = 'default',
  className,
}: {
  children: ReactNode
  tone?: 'default' | 'quiet' | 'leader' | 'success' | 'danger'
  className?: string
}) {
  return (
    <span className={cx('oc-tag', `oc-tag--${tone}`, className)}>
      {children}
    </span>
  )
}

export function Avatar({
  name,
  size = 'default',
  className,
}: {
  name: string
  size?: 'small' | 'default' | 'large'
  className?: string
}) {
  const initial = Array.from(name.trim())[0] ?? '·'
  return (
    <span
      className={cx('oc-avatar', `oc-avatar--${size}`, className)}
      aria-hidden="true"
    >
      {initial}
    </span>
  )
}

export function Status({
  children,
  online = true,
  label,
}: {
  children: ReactNode
  online?: boolean
  label?: string
}) {
  return (
    <span
      className={cx('oc-status', !online && 'oc-status--offline')}
      aria-label={label}
    >
      <span className="oc-status__dot" aria-hidden="true" />
      {children}
    </span>
  )
}
