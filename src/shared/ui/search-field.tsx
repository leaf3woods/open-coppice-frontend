import { useState, useId } from 'react'
import { cx } from './cx'
import { Icon } from './icon'
interface SearchFieldProps {
  label: string
  placeholder?: string
  initialValue?: string
  value?: string
  onValueChange?: (value: string) => void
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
  value: controlled,
  onValueChange,
  submitLabel = '搜索',
  clearSubmits = false,
  onSearch,
  onClear,
  size = 'default',
  className,
}: SearchFieldProps) {
  const [draft, setDraft] = useState(initialValue)
  const value = controlled ?? draft
  function setValue(next: string) {
    if (controlled === undefined) setDraft(next)
    onValueChange?.(next)
  }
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
