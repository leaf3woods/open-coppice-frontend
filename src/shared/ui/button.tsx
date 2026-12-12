import type { ComponentProps } from 'react'
import { Icon, type IconName } from './icon'

type ButtonProps = ComponentProps<'button'> & {
  variant?: 'primary' | 'outline' | 'quiet' | 'danger'
  icon?: IconName
}

const variants = {
  primary: 'button',
  outline: 'button button-outline',
  quiet: 'text-link',
  danger: 'button remove-button',
}

export function Button({
  variant = 'primary',
  type = 'button',
  icon,
  children,
  className = '',
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      className={variants[variant] + ' ' + className}
    >
      {icon && <Icon name={icon} size={17} />}
      {children}
    </button>
  )
}
