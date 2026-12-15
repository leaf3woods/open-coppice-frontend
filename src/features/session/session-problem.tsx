import { Link, useLocation } from 'react-router'
import { ApiError } from '../../shared/api'
import { FailureNotice } from '../../shared/ui/feedback'
import { useSession } from './session-context'

export function RequestProblem({
  error,
  retry,
  title,
}: {
  error: unknown
  retry?: () => void
  title?: string
}) {
  const { saveSession } = useSession()
  const { pathname, search } = useLocation()
  const expired = error instanceof ApiError && error.status === 401
  const action = expired ? (
    <Link
      className="oc-btn oc-btn--secondary"
      to={
        '/login?' + new URLSearchParams({ next: pathname + search }).toString()
      }
      onClick={() => {
        saveSession(null)
      }}
    >
      重新登录
    </Link>
  ) : undefined

  return (
    <FailureNotice
      error={error}
      retry={expired ? undefined : retry}
      action={action}
      title={title}
    />
  )
}
