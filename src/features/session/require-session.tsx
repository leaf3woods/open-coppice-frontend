import { Navigate, Outlet, useLocation } from 'react-router'
import { useSession } from './session-context'

export function RequireSession() {
  const { session } = useSession()
  const { pathname, search } = useLocation()
  if (session) return <Outlet />
  return (
    <Navigate
      to={{
        pathname: '/login',
        search:
          '?' + new URLSearchParams({ next: pathname + search }).toString(),
      }}
      replace
    />
  )
}
