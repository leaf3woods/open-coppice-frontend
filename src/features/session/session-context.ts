import { createContext, useContext } from 'react'

export interface Session {
  token: string
  username: string
}

export const SessionContext = createContext<{
  session: Session | null
  restoring: boolean
  expired: boolean
  saveSession: (session: Session | null) => void
  signOutIfCurrent: (token: string) => boolean
} | null>(null)

export function useSession() {
  const context = useContext(SessionContext)
  if (!context) throw new Error('SessionProvider is missing')
  return context
}
