import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import { cx } from './cx'
import { Icon } from './icon'
import { describedBy } from './field-attributes'
export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

interface SelectFieldProps {
  id: string
  label: ReactNode
  value: string
  options: readonly SelectOption[]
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

  useEffect(() => {
    if (open)
      document
        .getElementById(`${listId}-option-${String(active)}`)
        ?.scrollIntoView({ block: 'nearest' })
  }, [open, active, listId])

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
