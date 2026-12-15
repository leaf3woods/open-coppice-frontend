import type { ReactNode } from 'react'
import { errorMessage } from '../api'
import { cx } from './cx'
import { Icon } from './icon'

export function Alert({
  tone = 'danger',
  title,
  children,
  action,
  className,
}: {
  tone?: 'danger' | 'success' | 'info'
  title?: ReactNode
  children?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cx('oc-alert', `oc-alert--${tone}`, className)}
      role={tone === 'danger' ? 'alert' : 'status'}
    >
      <span className="oc-alert__icon" aria-hidden="true">
        {tone === 'success' && <Icon name="check" size={14} />}
        {tone === 'danger' && <Icon name="alert" size={15} />}
        {tone === 'info' && <span className="oc-alert__dot" />}
      </span>
      <div className="oc-alert__copy">
        {title && <strong>{title}</strong>}
        {children && <div className="oc-alert__body">{children}</div>}
      </div>
      {action && <div className="oc-alert__action">{action}</div>}
    </div>
  )
}

export function FailureNotice({
  error,
  retry,
  action,
  title,
}: {
  error: unknown
  retry?: (() => void) | undefined
  action?: ReactNode | undefined
  title?: string | undefined
}) {
  return (
    <div className="oc-failure" role="alert">
      <span className="oc-failure__mark" aria-hidden="true">
        !
      </span>
      <div className="oc-failure__copy">
        <strong>{title ?? '没有读到内容'}</strong>
        <p>{errorMessage(error)}</p>
      </div>
      <div className="oc-failure__action">
        {action}
        {retry && (
          <button
            className="oc-btn oc-btn--quiet"
            type="button"
            onClick={retry}
          >
            <span className="oc-btn__label">重试</span>
          </button>
        )}
      </div>
    </div>
  )
}

export function EmptyState({
  title,
  children,
  action,
  className,
}: {
  title: ReactNode
  children?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cx('oc-empty', className)}>
      <span className="oc-empty__sprout" aria-hidden="true" />
      <h2 className="oc-empty__title">{title}</h2>
      {children && <p className="oc-empty__body">{children}</p>}
      {action && <div className="oc-empty__action">{action}</div>}
    </div>
  )
}

export function SkeletonRows({
  label,
  rows = 4,
}: {
  label: string
  rows?: number
}) {
  return (
    <div className="oc-skeleton-group" role="status" aria-live="polite">
      <span className="oc-sr">{label}</span>
      <div className="oc-skeleton" aria-hidden="true">
        {Array.from({ length: rows }, (_, index) => (
          <div className="oc-skeleton__row" key={index}>
            <span className="oc-skeleton__line oc-skeleton__line--short" />
            <span className="oc-skeleton__line oc-skeleton__line--long" />
            <span className="oc-skeleton__line oc-skeleton__line--medium" />
          </div>
        ))}
      </div>
    </div>
  )
}
