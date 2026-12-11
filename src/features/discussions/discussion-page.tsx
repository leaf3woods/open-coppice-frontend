import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type SubmitEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { ApiError, errorMessage, readApi } from '../../shared/api'
import {
  firstLine,
  formatDate,
  type Comment,
  type Page,
  type Post,
} from '../library/library-api'
import { RequestProblem } from '../library/request-problem'
import { useSession } from '../session/session-context'

function BodyForm({
  label,
  action,
  pending,
  error,
  onSubmit,
}: {
  label: string
  action: string
  pending: boolean
  error: Error | null
  onSubmit: (body: string) => void
}) {
  const [body, setBody] = useState('')
  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (body.trim() && !pending) onSubmit(body.trim())
  }
  return (
    <form className="stack-form" onSubmit={submit}>
      <label>
        {label}
        <textarea
          value={body}
          onChange={(event) => {
            setBody(event.target.value)
          }}
          required
          rows={6}
        />
      </label>
      {error instanceof ApiError && error.status === 401 ? (
        <RequestProblem
          error={error}
          retry={() => {
            onSubmit(body.trim())
          }}
        />
      ) : (
        error && (
          <p role="alert" className="form-error">
            {errorMessage(error)}
          </p>
        )
      )}
      <button
        className="button"
        type="submit"
        disabled={pending || !body.trim()}
      >
        {pending ? '发送中…' : action}
      </button>
    </form>
  )
}

export function NewDiscussionPage() {
  const { session } = useSession()
  const [params] = useSearchParams()
  const topic = params.get('topic')
  const navigate = useNavigate()
  const client = useQueryClient()
  const create = useMutation({
    mutationFn: (body: string) =>
      readApi<Post>('forum/post', {
        token: session?.token ?? '',
        body: { body, topicIds: topic ? [topic] : [] },
      }),
    onSuccess: (post) => {
      void client.invalidateQueries({ queryKey: ['workspace', 'discussions'] })
      void navigate('/discussions/' + encodeURIComponent(post.id), {
        replace: true,
      })
    },
  })
  return (
    <section className="workspace-page reading-page">
      <Link
        className="back-link"
        to={
          '/discussions' + (topic ? '?topic=' + encodeURIComponent(topic) : '')
        }
      >
        返回讨论
      </Link>
      <div className="page-heading">
        <div>
          <h1>发起讨论</h1>
          <p>写下问题、观察或复核结果。列表会显示正文的首行。</p>
        </div>
      </div>
      <BodyForm
        label="讨论正文"
        action="发布讨论"
        pending={create.isPending}
        error={create.error}
        onSubmit={create.mutate}
      />
    </section>
  )
}

export function DiscussionPage() {
  const { id = '' } = useParams()
  const { session } = useSession()
  const token = session?.token ?? ''
  const [params, setParams] = useSearchParams()
  const [formVersion, setFormVersion] = useState(0)
  const [notice, setNotice] = useState('')
  const requestedPage = Number(params.get('replies'))
  const page =
    Number.isSafeInteger(requestedPage) &&
    requestedPage > 0 &&
    requestedPage <= 100_000_000
      ? requestedPage
      : 1
  const client = useQueryClient()
  const path = 'forum/post/' + encodeURIComponent(id)
  const post = useQuery({
    queryKey: ['workspace', 'post', id],
    queryFn: ({ signal }) => readApi<Post>(path, { token, signal }),
  })
  const comments = useQuery({
    queryKey: ['workspace', 'post', id, 'comments', page],
    queryFn: ({ signal }) =>
      readApi<Page<Comment>>(
        path + '/comments?pageSize=12&pageIndex=' + String(page - 1),
        { token, signal },
      ),
  })
  const reply = useMutation({
    mutationFn: (body: string) =>
      readApi<Comment>(path + '/comments', { token, body: { body } }),
    onSuccess: () => {
      setFormVersion((value) => value + 1)
      setNotice('回复已发布。')
      void client.invalidateQueries({
        queryKey: ['workspace', 'post', id, 'comments'],
      })
    },
  })

  function goToPage(value: number) {
    const next = new URLSearchParams(params)
    if (value === 1) next.delete('replies')
    else next.set('replies', String(value))
    setParams(next)
  }

  function startReply(body: string) {
    setNotice('')
    reply.mutate(body)
  }

  return (
    <article className="workspace-page reading-page">
      <Link className="back-link" to="/discussions">
        返回讨论
      </Link>
      {post.isPending ? (
        <p className="feedback" role="status">
          正在加载讨论…
        </p>
      ) : post.isError ? (
        <RequestProblem error={post.error} retry={() => void post.refetch()} />
      ) : (
        <>
          <div className="page-heading">
            <div>
              <h1>{firstLine(post.data.body) || '讨论'}</h1>
              <p>{formatDate(post.data.creationTime)}</p>
            </div>
          </div>
          <div className="topic-links">
            {post.data.topics.map((topic) => (
              <Link
                className="text-link"
                key={topic.id}
                to={'/discussions?topic=' + encodeURIComponent(topic.id)}
              >
                {topic.name}
              </Link>
            ))}
          </div>
          <div className="prose-text">{post.data.body}</div>
          <section className="replies">
            <h2>
              回复
              {comments.data ? ' · ' + String(comments.data.totalItems) : ''}
            </h2>
            {comments.isPending ? (
              <p className="feedback" role="status">
                正在加载回复…
              </p>
            ) : comments.isError ? (
              <RequestProblem
                error={comments.error}
                retry={() => void comments.refetch()}
              />
            ) : (
              <>
                {comments.data.content.length > 0 ? (
                  <ol className="entries">
                    {comments.data.content.map((comment) => (
                      <li className="reply" key={comment.id}>
                        <small>{formatDate(comment.creationTime)}</small>
                        <p className="prose-text">{comment.body}</p>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="feedback">还没有回复。</p>
                )}
                {(comments.data.totalPages > 1 || page > 1) && (
                  <nav className="pagination" aria-label="回复分页">
                    {page > 1 && (
                      <button
                        className="text-link"
                        onClick={() => {
                          goToPage(page - 1)
                        }}
                      >
                        上一页
                      </button>
                    )}
                    <span>
                      第 {page} 页 / 共 {comments.data.totalPages} 页
                    </span>
                    {page < comments.data.totalPages && (
                      <button
                        className="text-link"
                        onClick={() => {
                          goToPage(page + 1)
                        }}
                      >
                        下一页
                      </button>
                    )}
                  </nav>
                )}
              </>
            )}
            {notice && (
              <p role="status" className="result-count">
                {notice}
              </p>
            )}
            <BodyForm
              key={formVersion}
              label="写下回复"
              action="发布回复"
              pending={reply.isPending}
              error={reply.error}
              onSubmit={startReply}
            />
          </section>
        </>
      )}
    </article>
  )
}
