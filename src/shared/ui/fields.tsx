import type {
  InputHTMLAttributes,
  TextareaHTMLAttributes,
  ReactNode,
} from 'react'
import { cx } from './cx'
import { Icon } from './icon'
import type { SelectOption } from './select-field'
import { describedBy } from './field-attributes'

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
  options: readonly SelectOption[]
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
