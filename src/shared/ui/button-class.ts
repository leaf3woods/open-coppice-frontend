import { cx } from './cx'

export type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'danger'

export function buttonClassName(
  variant: ButtonVariant = 'primary',
  className?: string,
) {
  return cx('oc-btn', `oc-btn--${variant}`, className)
}
