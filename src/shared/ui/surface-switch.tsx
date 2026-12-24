import { SegmentedSwitch, type SegmentOption } from './segmented-switch'

export type Surface = 'canopy' | 'understory'
export type SurfaceMode = Surface | 'system'

const surfaces: readonly SegmentOption<Surface>[] = [
  { value: 'canopy', content: '林冠', label: '林冠' },
  { value: 'understory', content: '林下', label: '林下' },
]
const modes: readonly SegmentOption<SurfaceMode>[] = [
  ...surfaces,
  {
    value: 'system',
    content: '林间',
    label: '林间（跟随系统）',
    tooltip: '跟随系统',
  },
]

type SurfaceSwitchProps = { label?: string } & (
  | { variant: 'two'; mode: Surface; onChange: (next: Surface) => void }
  | {
      variant?: 'three'
      mode: SurfaceMode
      onChange: (next: SurfaceMode) => void
    }
)

export function SurfaceSwitch(props: SurfaceSwitchProps) {
  const label = props.label ?? '表面主题'
  if (props.variant === 'two') {
    return (
      <SegmentedSwitch
        value={props.mode}
        options={surfaces}
        onChange={props.onChange}
        label={label}
      />
    )
  }
  return (
    <SegmentedSwitch
      value={props.mode}
      options={modes}
      onChange={props.onChange}
      label={label}
    />
  )
}
