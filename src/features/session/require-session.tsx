import { Navigate, Outlet, useLocation } from 'react-router'
import { useSession } from './session-context'

export function RequireSession() {
  const { session, restoring } = useSession()
  const { pathname, search } = useLocation()
  if (restoring)
    return (
      <p role="status" className="oc-page-frame">
        正在确认登录状态…
      </p>
    )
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
