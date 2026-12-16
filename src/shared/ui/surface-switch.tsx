import './surface-switch.css'

export type Surface = 'canopy' | 'understory'

export function SurfaceSwitch({
  surface,
  onChange,
  label = '表面主题',
}: {
  surface: Surface
  onChange: (next: Surface) => void
  label?: string
}) {
  return (
    <div className="oc-surface-switch" role="group" aria-label={label}>
      <span
        className="oc-surface-switch__thumb"
        style={{
          transform:
            surface === 'canopy' ? 'translateX(0)' : 'translateX(100%)',
        }}
        aria-hidden="true"
      />
      <button
        type="button"
        aria-pressed={surface === 'canopy'}
        onClick={() => {
          onChange('canopy')
        }}
      >
        林冠
      </button>
      <button
        type="button"
        aria-pressed={surface === 'understory'}
        onClick={() => {
          onChange('understory')
        }}
      >
        林下
      </button>
    </div>
  )
}
