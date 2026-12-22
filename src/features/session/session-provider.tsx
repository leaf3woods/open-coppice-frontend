import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { SessionContext, type Session } from './session-context'

const key = 'open-coppice.session.v1'
// Only a random revision is persisted across tabs; the bearer stays in sessionStorage.
const revisionKey = 'open-coppice.session-revision'
type Record = Session & { revision?: string }
type Message =
  | { kind: 'request' }
  | { kind: 'session'; value: Record }
  | { kind: 'clear'; revision: string | null }
function expires(record: Session) {
  try {
    const part = record.token.split('.')[1]
    const payload: unknown = JSON.parse(
      atob((part ?? '').replace(/-/g, '+').replace(/_/g, '/')),
    )
    if (
      payload &&
      typeof payload === 'object' &&
      'exp' in payload &&
      typeof payload.exp === 'number'
    )
      return payload.exp * 1000
  } catch {
    /* Test and opaque tokens are validated by the server. */
  }
  return Number.POSITIVE_INFINITY
}
function isCurrent(record: Record) {
  try {
    const latest = localStorage.getItem(revisionKey)
    return !latest || latest === record.revision
  } catch {
    return true
  }
}
function valid(value: unknown): value is Record {
  return (
    !!value &&
    typeof value === 'object' &&
    'username' in value &&
    typeof value.username === 'string' &&
    'token' in value &&
    typeof value.token === 'string' &&
    !!value.token
  )
}
function restore(): Record | null {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(key) ?? 'null')
    if (valid(value) && expires(value) > Date.now() && isCurrent(value))
      return value
    sessionStorage.removeItem(key)
  } catch {
    /* Storage may be disabled. */
  }
  return null
}
export function SessionProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient()
  const [session, setSession] = useState<Record | null>(restore)
  const [restoring, setRestoring] = useState(
    !session && typeof BroadcastChannel !== 'undefined',
  )
  const [expired, setExpired] = useState(false)
  const current = useRef(session)
  const channel = useRef<BroadcastChannel | null>(null)
  const accept = useCallback(
    (next: Record | null) => {
      if (current.current?.token !== next?.token)
        client.removeQueries({ queryKey: ['workspace'] })
      current.current = next
      try {
        if (next) sessionStorage.setItem(key, JSON.stringify(next))
        else sessionStorage.removeItem(key)
      } catch {
        /* Keep the authenticated page usable in memory. */
      }
      if (next) setExpired(false)
      setSession(next)
      setRestoring(false)
    },
    [client],
  )
  const saveSession = useCallback(
    (next: Session | null, expired = false) => {
      setExpired(expired)
      const previous = current.current
      const revision = crypto.getRandomValues(new Uint32Array(4)).join('-')
      try {
        localStorage.setItem(revisionKey, revision)
      } catch {
        /* In-memory fallback. */
      }
      if (next) {
        const record = { ...next, revision }
        accept(record)
        channel.current?.postMessage({
          kind: 'session',
          value: record,
        } satisfies Message)
      } else {
        accept(null)
        if (previous)
          channel.current?.postMessage({
            kind: 'clear',
            revision: previous.revision ?? null,
          } satisfies Message)
      }
    },
    [accept],
  )
  const signOutIfCurrent = useCallback(
    (token: string) => {
      const record = current.current
      if (record?.token !== token || !isCurrent(record)) return false
      saveSession(null)
      return true
    },
    [saveSession],
  )
  useEffect(() => {
    const bus =
      typeof BroadcastChannel === 'undefined'
        ? null
        : new BroadcastChannel('open-coppice:session')
    channel.current = bus
    if (bus) {
      bus.onmessage = ({ data }: { data: Message }) => {
        const previous = current.current
        if (
          data.kind === 'request' &&
          previous &&
          isCurrent(previous) &&
          expires(previous) > Date.now()
        )
          bus.postMessage({
            kind: 'session',
            value: previous,
          } satisfies Message)
        if (
          data.kind === 'session' &&
          valid(data.value) &&
          expires(data.value) > Date.now() &&
          isCurrent(data.value)
        )
          accept(data.value)
        if (
          data.kind === 'clear' &&
          previous &&
          (previous.revision ?? null) === data.revision
        )
          accept(null)
      }
      if (!current.current)
        bus.postMessage({ kind: 'request' } satisfies Message)
    }
    const ready = window.setTimeout(() => {
      setRestoring(false)
    }, 450)
    const expire = (event: Event) => {
      if (
        event instanceof CustomEvent &&
        current.current?.token === event.detail
      ) {
        if (current.current && isCurrent(current.current))
          saveSession(null, true)
        else accept(null)
      }
    }
    const wake = () => {
      if (!current.current) return
      if (!isCurrent(current.current)) {
        accept(null)
        bus?.postMessage({ kind: 'request' } satisfies Message)
      } else if (expires(current.current) <= Date.now()) saveSession(null, true)
    }
    window.addEventListener('coppice:expired', expire)
    window.addEventListener('pageshow', wake)
    document.addEventListener('visibilitychange', wake)
    return () => {
      window.clearTimeout(ready)
      bus?.close()
      channel.current = null
      window.removeEventListener('coppice:expired', expire)
      window.removeEventListener('pageshow', wake)
      document.removeEventListener('visibilitychange', wake)
    }
  }, [accept, saveSession])
  useEffect(() => {
    if (!session) return
    const ms = expires(session) - Date.now()
    if (!Number.isFinite(ms) || ms > 2147483647) return
    const timer = window.setTimeout(
      () => {
        if (current.current?.token === session.token && isCurrent(session))
          saveSession(null, true)
      },
      Math.max(0, ms),
    )
    return () => {
      window.clearTimeout(timer)
    }
  }, [session, saveSession])
  return (
    <SessionContext.Provider
      value={{ session, restoring, expired, saveSession, signOutIfCurrent }}
    >
      {children}
    </SessionContext.Provider>
  )
}
