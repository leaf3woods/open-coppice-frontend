import { Link, useLocation } from 'react-router'
import { ApiError, errorMessage } from '../../shared/api'
import { useSession } from '../session/session-context'

export function RequestProblem({
  error,
  retry,
}: {
  error: Error
  retry?: () => void
}) {
  const { saveSession } = useSession()
  const { pathname, search } = useLocation()
  const expired = error instanceof ApiError && error.status === 401
  if (!retry && !expired)
    return (
      <p role="alert" className="form-error">
        {errorMessage(error)}
      </p>
    )
  return (
    <div className="feedback">
      <p role="alert">{errorMessage(error)}</p>
      {expired ? (
        <Link
          className="text-link"
          to={
            '/login?' +
            new URLSearchParams({ next: pathname + search }).toString()
          }
          onClick={() => {
            saveSession(null)
          }}
        >
          重新登录
        </Link>
      ) : (
        <button type="button" className="text-link" onClick={retry}>
          重试
        </button>
      )}
    </div>
  )
}
