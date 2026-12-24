import { useEffect, useState } from 'react'
import type { Surface } from './surface-switch'

const systemQuery = '(prefers-color-scheme: dark)'

function prefersDark() {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia(systemQuery).matches
  )
}

export function useSystemSurface(): Surface {
  const [dark, setDark] = useState(prefersDark)
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const query = window.matchMedia(systemQuery)
    function update(event: MediaQueryListEvent) {
      setDark(event.matches)
    }
    query.addEventListener('change', update)
    return () => {
      query.removeEventListener('change', update)
    }
  }, [])
  return dark ? 'understory' : 'canopy'
}
