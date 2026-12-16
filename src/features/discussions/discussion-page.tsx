import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { readApi } from '../../shared/api'
import { useDocumentTitle } from '../../shared/use-document-title'
import { Alert, EmptyState, SkeletonRows } from '../../shared/ui/feedback'
import { Markdown } from '../../shared/ui/markdown'
import { BackLink, Pagination } from '../../shared/ui/navigation'
import { useSession } from '../session/session-context'
import { RequestProblem } from '../session/session-problem'
import {
  formatDate,
  firstLine,
  type Comment,
  type Page,
  type Post,
} from '../library/library-api'
import { DiscussionBodyForm } from './discussion-body-form'
import './discussions.css'

function replyPage(value: string | null) {
  const page = Number(value)
  return Number.isSafeInteger(page) && page > 0 && page <= 100_000_000
    ? page
    : 1
}

export function DiscussionPage() {
  const { id = '' } = useParams()
  const { session } = useSession()
  const token = session?.token ?? ''
  const [params] = useSearchParams()
  const page = replyPage(params.get('replies'))
  const [formVersion, setFormVersion] = useState(0)
  const [notice, setNotice] = useState('')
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

  const title = firstLine(post.data?.body ?? '') || '讨论'
  useDocumentTitle(title)

  function repliesHref(value: number) {
    const next = new URLSearchParams(params)
    if (value === 1) next.delete('replies')
    else next.set('replies', String(value))
    return '?' + next.toString()
  }

  return (
    <article className="oc-page-frame oc-discussion">
      <section className="oc-discussion__section">
        <div className="oc-module">
          <header className="oc-module__intro">
            <BackLink to="/discussions">返回讨论</BackLink>
            <h1>{title}</h1>
            {post.data && (
              <>
                <p className="oc-discussion__date">
                  {formatDate(post.data.creationTime)}
                </p>
                {post.data.topics.length > 0 && (
                  <div className="oc-discussion__topics">
                    {post.data.topics.map((topic) => (
                      <Link
                        className="oc-tag"
                        key={topic.id}
                        to={
                          '/discussions?topic=' + encodeURIComponent(topic.id)
                        }
                      >
                        {topic.name}
                      </Link>
                    ))}
                  </div>
                )}
              </>
            )}
          </header>
          <div className="oc-module__body">
            {post.isPending ? (
              <SkeletonRows label="正在加载讨论…" rows={4} />
            ) : post.isError ? (
              <RequestProblem
                error={post.error}
                retry={() => void post.refetch()}
                title="讨论没有读到"
              />
            ) : (
              <div className="oc-discussion__post">
                <Markdown source={post.data.body} />
              </div>
            )}
          </div>
        </div>
      </section>

      {post.isSuccess && (
        <section className="oc-discussion__section">
          <div className="oc-module">
            <header className="oc-module__intro">
              <h2>回复</h2>
              <p>回复会按时间留在这里。</p>
              <a className="oc-discussion__jump" href="#reply">
                跳到写下回复
              </a>
            </header>
            <div className="oc-module__body">
              {comments.isPending ? (
                <SkeletonRows label="正在加载回复…" rows={3} />
              ) : comments.isError ? (
                <RequestProblem
                  error={comments.error}
                  retry={() => void comments.refetch()}
                  title="回复没有读到"
                />
              ) : (
                <>
                  {comments.data.content.length > 0 ? (
                    <ol className="oc-replies">
                      {comments.data.content.map((comment) => (
                        <li className="oc-reply" key={comment.id}>
                          <span className="oc-reply__dot" aria-hidden="true" />
                          <div className="oc-reply__content">
                            <p className="oc-reply__meta">
                              回复 · {formatDate(comment.creationTime)}
                            </p>
                            <Markdown source={comment.body} />
                          </div>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <EmptyState title="还没有回复。">
                      把复核结果、反例或补充证据写下来，让这条讨论继续生长。
                    </EmptyState>
                  )}
                  <div className="oc-discussion__replies-footer">
                    <p className="oc-result-count" role="status">
                      共 {comments.data.totalItems} 条回复
                    </p>
                    <Pagination
                      page={page}
                      pages={comments.data.totalPages}
                      label="回复分页"
                      href={repliesHref}
                    />
                  </div>
                </>
              )}

              {notice && (
                <Alert tone="success" className="oc-discussion__notice">
                  {notice}
                </Alert>
              )}
              <div className="oc-discussion__composer" id="reply">
                <h3>写下回复</h3>
                <DiscussionBodyForm
                  key={id + '/' + String(formVersion)}
                  label="回复正文"
                  action="发布回复"
                  pendingLabel="发送中…"
                  pending={reply.isPending}
                  error={reply.error}
                  onSubmit={(body) => {
                    setNotice('')
                    reply.mutate(body)
                  }}
                />
              </div>
            </div>
          </div>
        </section>
      )}
    </article>
  )
}
