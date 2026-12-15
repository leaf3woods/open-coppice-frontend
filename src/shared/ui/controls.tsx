import {
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react'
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

function describedBy(
  id: string,
  hint: string | undefined,
  error: string | undefined,
) {
  const parts = [hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(
    Boolean,
  )
  return parts.length > 0 ? parts.join(' ') : undefined
}

interface TextFieldProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'id' | 'name'
> {
  id: string
  name: string
  label: ReactNode
  hint?: string
  error?: string
  optional?: boolean
}

export function TextField({
  id,
  name,
  label,
  hint,
  error,
  optional = false,
  className,
  ...rest
}: TextFieldProps) {
  return (
    <div className={cx('oc-field', error && 'oc-field--error', className)}>
      <label className="oc-field__label" htmlFor={id}>
        {label}
        {optional && <span className="oc-field__optional">选填</span>}
      </label>
      <input
        {...rest}
        className="oc-input"
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
      />
      {hint && (
        <p className="oc-field__hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {error && (
        <p className="oc-field__error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  )
}

interface TextAreaFieldProps extends Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  'id' | 'name'
> {
  id: string
  name: string
  label: ReactNode
  hint?: string
  error?: string
  optional?: boolean
}

export function TextAreaField({
  id,
  name,
  label,
  hint,
  error,
  optional = false,
  className,
  ...rest
}: TextAreaFieldProps) {
  return (
    <div className={cx('oc-field', error && 'oc-field--error', className)}>
      <label className="oc-field__label" htmlFor={id}>
        {label}
        {optional && <span className="oc-field__optional">选填</span>}
      </label>
      <textarea
        {...rest}
        className="oc-input oc-textarea"
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
      />
      {hint && (
        <p className="oc-field__hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {error && (
        <p className="oc-field__error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  )
}

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

interface SelectFieldProps {
  id: string
  label: ReactNode
  value: string
  options: SelectOption[]
  onChange: (value: string) => void
  hint?: string
  error?: string
  optional?: boolean
  disabled?: boolean
  className?: string
}

export function SelectField({
  id,
  label,
  value,
  options,
  onChange,
  hint,
  error,
  optional = false,
  disabled = false,
  className,
}: SelectFieldProps) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const listId = useId()
  const labelId = `${id}-label`
  const selectedIndex = Math.max(
    options.findIndex((option) => option.value === value),
    0,
  )
  const selected = options[selectedIndex]

  useEffect(() => {
    if (!open) return
    function closeOnPointerDown(event: PointerEvent) {
      if (!(event.target instanceof Node)) return
      if (!root.current?.contains(event.target)) setOpen(false)
    }
    window.addEventListener('pointerdown', closeOnPointerDown)
    return () => {
      window.removeEventListener('pointerdown', closeOnPointerDown)
    }
  }, [open])

  function openList() {
    if (disabled) return
    setActive(selectedIndex)
    setOpen(true)
  }

  function choose(index: number) {
    const option = options[index]
    if (!option || option.disabled) return
    onChange(option.value)
    setOpen(false)
    trigger.current?.focus()
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>) {
    const last = options.length - 1
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        if (!open) openList()
        else setActive((current) => Math.min(current + 1, last))
        break
      case 'ArrowUp':
        event.preventDefault()
        if (!open) openList()
        else setActive((current) => Math.max(current - 1, 0))
        break
      case 'Home':
        if (open) {
          event.preventDefault()
          setActive(0)
        }
        break
      case 'End':
        if (open) {
          event.preventDefault()
          setActive(last)
        }
        break
      case 'Enter':
      case ' ':
        event.preventDefault()
        if (open) choose(active)
        else openList()
        break
      case 'Escape':
        if (open) {
          event.preventDefault()
          setOpen(false)
        }
        break
      case 'Tab':
        if (open) setOpen(false)
        break
      default:
        break
    }
  }

  return (
    <div
      className={cx(
        'oc-field',
        'oc-select-field',
        error && 'oc-field--error',
        className,
      )}
    >
      <span className="oc-field__label" id={labelId}>
        {label}
        {optional && <span className="oc-field__optional">选填</span>}
      </span>
      <div className="oc-select" ref={root}>
        <button
          ref={trigger}
          type="button"
          className="oc-select__trigger"
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-labelledby={labelId}
          aria-activedescendant={
            open ? `${listId}-option-${String(active)}` : undefined
          }
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, hint, error)}
          disabled={disabled}
          onClick={() => {
            if (open) setOpen(false)
            else openList()
          }}
          onKeyDown={handleKeyDown}
          onBlur={() => {
            setOpen(false)
          }}
        >
          <span>{selected?.label ?? ''}</span>
          <span
            className={open ? 'oc-chevron oc-chevron--open' : 'oc-chevron'}
            aria-hidden="true"
          />
        </button>
        {open && (
          <ul
            className="oc-select__panel"
            id={listId}
            role="listbox"
            aria-labelledby={labelId}
          >
            {options.map((option, index) => (
              <li
                key={option.value || 'empty'}
                id={`${listId}-option-${String(index)}`}
                className={cx(
                  'oc-select__option',
                  index === active && 'is-active',
                  option.disabled && 'is-disabled',
                )}
                role="option"
                aria-selected={option.value === value}
                aria-disabled={option.disabled ? true : undefined}
                onMouseEnter={() => {
                  if (!option.disabled) setActive(index)
                }}
                onMouseDown={(event) => {
                  event.preventDefault()
                }}
                onClick={() => {
                  choose(index)
                }}
              >
                <span>{option.label}</span>
                {option.value === value && <Icon name="check" size={16} />}
              </li>
            ))}
          </ul>
        )}
      </div>
      {hint && (
        <p className="oc-field__hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {error && (
        <p className="oc-field__error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  )
}

interface SwitchProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label: ReactNode
  description?: ReactNode
  disabled?: boolean
  className?: string
}

export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  className,
}: SwitchProps) {
  return (
    <label className={cx('oc-switch', className)}>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={(event) => {
          onChange(event.target.checked)
        }}
      />
      <span className="oc-switch__track" aria-hidden="true">
        <span className="oc-switch__thumb" />
      </span>
      <span className="oc-switch__label">
        {label}
        {description && <small>{description}</small>}
      </span>
    </label>
  )
}

interface CheckboxFieldProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label: ReactNode
  disabled?: boolean
  className?: string
}

export function CheckboxField({
  checked,
  onChange,
  label,
  disabled = false,
  className,
}: CheckboxFieldProps) {
  return (
    <label className={cx('oc-check', className)}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => {
          onChange(event.target.checked)
        }}
      />
      <span className="oc-check__box" aria-hidden="true">
        <Icon name="check" size={13} />
      </span>
      <span>{label}</span>
    </label>
  )
}

interface RadioGroupProps {
  legend: ReactNode
  name: string
  value: string
  options: SelectOption[]
  onChange: (value: string) => void
  className?: string
}

export function RadioGroup({
  legend,
  name,
  value,
  options,
  onChange,
  className,
}: RadioGroupProps) {
  return (
    <fieldset className={cx('oc-choice', className)}>
      <legend className="oc-field__label">{legend}</legend>
      <div className="oc-choice__options">
        {options.map((option) => (
          <label className="oc-radio" key={option.value || 'empty'}>
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              disabled={option.disabled}
              onChange={(event) => {
                onChange(event.target.value)
              }}
            />
            <span className="oc-radio__dot" aria-hidden="true" />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

interface SearchFieldProps {
  label: string
  placeholder?: string
  initialValue?: string
  submitLabel?: string
  clearSubmits?: boolean
  onSearch: (value: string) => void
  onClear?: () => void
  size?: 'default' | 'hero'
  className?: string
}

export function SearchField({
  label,
  placeholder,
  initialValue = '',
  submitLabel = '搜索',
  clearSubmits = false,
  onSearch,
  onClear,
  size = 'default',
  className,
}: SearchFieldProps) {
  const [value, setValue] = useState(initialValue)
  const inputId = useId()

  function clear() {
    setValue('')
    if (clearSubmits) {
      if (onClear) onClear()
      else onSearch('')
    } else {
      onClear?.()
    }
  }

  return (
    <form
      className={cx('oc-search', `oc-search--${size}`, className)}
      role="search"
      onSubmit={(event) => {
        event.preventDefault()
        onSearch(value.trim())
      }}
    >
      <span className="oc-search__icon" aria-hidden="true">
        <Icon name="search" size={size === 'hero' ? 22 : 20} />
      </span>
      <label className="oc-sr" htmlFor={inputId}>
        {label}
      </label>
      <input
        className="oc-search__input"
        id={inputId}
        type="search"
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        onChange={(event) => {
          setValue(event.target.value)
        }}
      />
      {value && (
        <button className="oc-search__clear" type="button" onClick={clear}>
          清除
        </button>
      )}
      <button
        className="oc-search__submit"
        type="submit"
        aria-label={submitLabel}
      >
        <span>搜索</span>
        <Icon name="arrow" size={17} />
      </button>
    </form>
  )
}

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
