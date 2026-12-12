import { useId } from 'react'
import { Button } from './button'
import { Icon } from './icon'

interface SearchProps {
  label: string
  placeholder?: string
  buttonLabel?: string
  initial?: string
  onSearch: (keyword: string) => void
}

export function SearchForm({
  label,
  placeholder = label,
  buttonLabel = '搜索',
  initial = '',
  onSearch,
}: SearchProps) {
  const id = useId()
  return (
    <form
      role="search"
      className="search-form"
      onSubmit={(event) => {
        event.preventDefault()
        const value = new FormData(event.currentTarget).get('q')
        onSearch(typeof value === 'string' ? value.trim() : '')
      }}
    >
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Icon name="search" />
      <input
        id={id}
        type="search"
        name="q"
        key={initial}
        defaultValue={initial}
        placeholder={placeholder}
      />
      <Button type="submit">{buttonLabel}</Button>
    </form>
  )
}
