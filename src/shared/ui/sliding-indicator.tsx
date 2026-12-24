import { useLayoutEffect, useRef } from 'react'

/** A single moving underline for links or tabs, including unequal item widths. */
export function SlidingIndicator({
  selected,
  activeSelector,
  inset = 0,
}: {
  selected: string | number
  activeSelector: string
  inset?: number
}) {
  const ref = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const indicator = ref.current
    const track = indicator?.parentElement
    if (!indicator || !track) return

    function align() {
      if (!indicator || !track) return
      const active = track.querySelector<HTMLElement>(activeSelector)
      if (!active) {
        indicator.style.opacity = '0'
        return
      }
      const target = active.getBoundingClientRect()
      const container = track.getBoundingClientRect()
      const width = Math.max(0, target.width - inset * 2)
      const x = target.left - container.left + inset
      indicator.style.transform = `translateX(${String(x)}px) scaleX(${String(width)})`
      indicator.style.opacity = '1'
    }

    align()
    const observer = new ResizeObserver(align)
    observer.observe(track)
    for (const item of track.children) {
      if (item !== indicator) observer.observe(item)
    }
    return () => {
      observer.disconnect()
    }
  }, [selected, activeSelector, inset])

  return <span ref={ref} className="oc-sliding-indicator" aria-hidden="true" />
}
