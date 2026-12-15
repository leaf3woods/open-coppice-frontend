import { createContext, useContext } from 'react'

export type Surface = 'canopy' | 'understory'
export type ThemeMode = 'page' | 'canopy' | 'understory' | 'system'

export interface ThemeValue {
  mode: ThemeMode
  surface: Surface
  setMode: (mode: ThemeMode) => void
}

export const ThemeContext = createContext<ThemeValue | null>(null)

export function useTheme() {
  const value = useContext(ThemeContext)
  if (!value) throw new Error('ThemeProvider is missing')
  return value
}
