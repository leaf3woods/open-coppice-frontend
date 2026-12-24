import { useLayoutEffect, useState, type ReactNode } from 'react'
import { ThemeContext, type ThemeMode } from './theme-context'
import { useSystemSurface } from '../shared/ui/use-system-surface'

const storageKey = 'open-coppice.theme.v1'

function storedMode(): ThemeMode {
  try {
    const value = localStorage.getItem(storageKey)
    if (value === 'canopy' || value === 'understory' || value === 'system') {
      return value
    }
  } catch {
    // A blocked storage area simply leaves the system preference in charge.
  }
  return 'system'
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(storedMode)
  const systemSurface = useSystemSurface()
  const surface = mode === 'system' ? systemSurface : mode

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
