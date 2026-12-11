import { useQueryClient } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { SessionContext, type Session } from './session-context'

const sessionKey = 'open-coppice.session.v1'

function restoreSession(): Session | null {
  try {
    const value: unknown = JSON.parse(
      sessionStorage.getItem(sessionKey) ?? 'null',
    )
    if (
      typeof value === 'object' &&
      value !== null &&
      'token' in value &&
      typeof value.token === 'string' &&
      value.token &&
      'username' in value &&
      typeof value.username === 'string'
    ) {
      return { token: value.token, username: value.username }
    }
  } catch {
    // The session can still be used in memory when browser storage is unavailable.
  }
  return null
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState(restoreSession)
  const client = useQueryClient()

  function saveSession(next: Session | null) {
    try {
      if (next) sessionStorage.setItem(sessionKey, JSON.stringify(next))
      else sessionStorage.removeItem(sessionKey)
    } catch {
      // Keep the in-memory session authoritative for this page.
    }
    client.removeQueries({ queryKey: ['workspace'] })
    setSession(next)
  }

  return (
    <SessionContext.Provider value={{ session, saveSession }}>
      {children}
    </SessionContext.Provider>
  )
}
