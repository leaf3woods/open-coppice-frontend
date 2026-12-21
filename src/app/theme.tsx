import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import { ThemeContext, type ThemeMode } from './theme-context'
import type { Surface } from '../shared/ui/surface-switch'

const storageKey = 'open-coppice.theme.v1'

function storedMode(): ThemeMode {
  try {
    const value = localStorage.getItem(storageKey)
    if (
      value === 'page' ||
      value === 'canopy' ||
      value === 'understory' ||
      value === 'system'
    ) {
      return value
    }
  } catch {
    // A blocked storage area simply leaves the page default in charge.
  }
  return 'page'
}

function prefersDark() {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  )
}

function pageSurface(pathname: string): Surface {
  if (pathname === '/') return 'understory'
  if (pathname === '/groups' || pathname.startsWith('/groups/')) {
    return 'understory'
  }
  return 'canopy'
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const [mode, setModeState] = useState<ThemeMode>(storedMode)
  const [systemDark, setSystemDark] = useState(prefersDark)

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    function update(event: MediaQueryListEvent) {
      setSystemDark(event.matches)
    }
    query.addEventListener('change', update)
    return () => {
      query.removeEventListener('change', update)
    }
  }, [])

  const surface: Surface =
    mode === 'canopy' || mode === 'understory'
      ? mode
      : mode === 'system'
        ? systemDark
          ? 'understory'
          : 'canopy'
        : pageSurface(pathname)

  useLayoutEffect(() => {
    const root = document.documentElement
    const meta = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]',
    )
    const previousMeta = meta?.getAttribute('content') ?? null
    root.dataset.surface = surface
    if (meta) {
      meta.content = surface === 'understory' ? '#1c1410' : '#f4ede0'
    }
    return () => {
      delete root.dataset.surface
      if (meta) {
        if (previousMeta === null) meta.removeAttribute('content')
        else meta.content = previousMeta
      }
    }
  }, [surface])

  function setMode(next: ThemeMode) {
    setModeState(next)
    try {
      localStorage.setItem(storageKey, next)
    } catch {
      // The chosen surface still applies for this tab while storage is blocked.
    }
  }

  return (
    <ThemeContext.Provider value={{ mode, surface, setMode }}>
      {children}
    </ThemeContext.Provider>
  )
}
