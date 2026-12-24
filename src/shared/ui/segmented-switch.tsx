import type { ReactNode } from 'react'
import './segmented-switch.css'

export interface SegmentOption<T extends string> {
  value: T
  content: ReactNode
  label: string
  tooltip?: string
}

export function SegmentedSwitch<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T
  options: readonly SegmentOption<T>[]
  onChange: (next: T) => void
  label: string
}) {
  if (options.length === 0) return null
  const selected = options.findIndex((option) => option.value === value)
  return (
    <div
      className="oc-segmented-switch"
      role="group"
      aria-label={label}
      style={{ gridTemplateColumns: `repeat(${String(options.length)}, 1fr)` }}
    >
      {selected >= 0 && (
        <span
          className="oc-segmented-switch__thumb"
          style={{
            width: `calc((100% - 0.4rem) / ${String(options.length)})`,
            transform: `translateX(${String(selected * 100)}%)`,
          }}
          aria-hidden="true"
        />
      )}
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-label={option.label}
          aria-pressed={option.value === value}
          title={option.tooltip}
          onClick={() => {
            onChange(option.value)
          }}
        >
          {option.content}
        </button>
      ))}
    </div>
  )
}
