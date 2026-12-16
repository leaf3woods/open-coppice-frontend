import { useState, type ReactNode } from 'react'
import { ApiError, errorMessage } from '../../shared/api'
import { Button } from '../../shared/ui/button'
import { TextAreaField } from '../../shared/ui/fields'
import { Alert } from '../../shared/ui/feedback'
import { RequestProblem } from '../session/session-problem'

export function DiscussionBodyForm({
  label,
  action,
  pendingLabel = '发布中…',
  pending,
  error,
  onSubmit,
  children,
  extra,
}: {
  label: string
  action: string
  pendingLabel?: string
  pending: boolean
  error: unknown
  onSubmit: (body: string) => void
  children?: ReactNode
  extra?: ReactNode
}) {
  const [body, setBody] = useState('')

  return (
    <form
      className="oc-discussion-form"
      onSubmit={(event) => {
        event.preventDefault()
        const value = body.trim()
        if (value && !pending) onSubmit(value)
      }}
    >
      <TextAreaField
        id="discussion-body"
        name="body"
        label={label}
        value={body}
        rows={7}
        maxLength={20_000}
        required
        placeholder="写下问题、观察或复核结果。第一行会成为讨论标题。"
        onChange={(event) => {
          setBody(event.target.value)
        }}
      />
      {children}
      {Boolean(error) &&
        (error instanceof ApiError && error.status === 401 ? (
          <RequestProblem error={error} />
        ) : (
          <Alert title="没有发布成功">{errorMessage(error)}</Alert>
        ))}
      <div className="oc-discussion-form__actions">
        <Button
          type="submit"
          disabled={pending || !body.trim()}
          loading={pending}
        >
          {pending ? pendingLabel : action}
        </Button>
        {extra}
      </div>
    </form>
  )
}
