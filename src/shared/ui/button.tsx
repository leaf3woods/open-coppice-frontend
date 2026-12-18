import type { ButtonHTMLAttributes, ComponentPropsWithRef } from 'react'
import { Icon, type IconName } from './icon'
import { cx } from './cx'
import { buttonClassName, type ButtonVariant } from './button-class'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  icon?: IconName
  iconPosition?: 'start' | 'end'
  loading?: boolean
  success?: boolean
}

export function Button({
  variant = 'primary',
  icon,
  iconPosition = 'start',
  loading = false,
  success = false,
  className,
  children,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      className={buttonClassName(variant, className)}
      disabled={disabled ? true : loading}
      aria-busy={loading || undefined}
    >
      {icon && iconPosition === 'start' && !loading && !success && (
        <span className="oc-btn__icon" aria-hidden="true">
          <Icon name={icon} size={17} />
        </span>
      )}
      {loading && <span className="oc-spinner" aria-hidden="true" />}
      {success && !loading && (
        <span className="oc-btn__icon" aria-hidden="true">
          <Icon name="check" size={17} />
        </span>
      )}
      <span className="oc-btn__label">{children}</span>
      {icon && iconPosition === 'end' && !loading && !success && (
        <span className="oc-btn__icon" aria-hidden="true">
          <Icon name={icon} size={17} />
        </span>
      )}
    </button>
  )
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: IconName
  label: string
  tone?: 'default' | 'success' | 'danger'
  hideTooltip?: boolean
}

export function IconButton({
  icon,
  label,
  tone = 'default',
  hideTooltip = false,
  className,
  type = 'button',
  ...rest
}: IconButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      className={cx('oc-icon-btn', `oc-icon-btn--${tone}`, className)}
      aria-label={label}
      data-tooltip={hideTooltip ? undefined : label}
    >
      <Icon name={icon} size={18} />
    </button>
  )
}

// Used by compound patterns showcased in Lab, such as member rows and tabs.
export function ActionButton({
  type = 'button',
  className,
  ...props
}: ComponentPropsWithRef<'button'>) {
  return (
    <button {...props} type={type} className={cx('oc-action-btn', className)} />
  )
}
