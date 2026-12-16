import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { readApi } from '../../shared/api'
import { useDocumentTitle } from '../../shared/use-document-title'
import { SelectField } from '../../shared/ui/select-field'
import { BackLink } from '../../shared/ui/navigation'
import { useSession } from '../session/session-context'
import { useTopicOptions } from '../library/use-topic-options'
import { RequestProblem } from '../session/session-problem'
import { type Post } from '../library/library-api'
import { DiscussionBodyForm } from './discussion-body-form'
import './discussions.css'

export function NewDiscussionPage() {
  useDocumentTitle('发起讨论')
  const { session } = useSession()
  const token = session?.token ?? ''
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const client = useQueryClient()
  const topicFromUrl = params.get('topic') ?? ''
  const [topicId, setTopicId] = useState(topicFromUrl)

  const topics = useTopicOptions(token, topicId)
  const create = useMutation({
    mutationFn: (body: string) =>
      readApi<Post>('forum/post', {
        token,
        body: { body, topicIds: topicId ? [topicId] : [] },
      }),
    onSuccess: (post) => {
      void client.invalidateQueries({ queryKey: ['workspace', 'discussions'] })
      void navigate('/discussions/' + encodeURIComponent(post.id), {
        replace: true,
      })
    },
  })

  const backHref =
    '/discussions' +
    (topicFromUrl ? '?topic=' + encodeURIComponent(topicFromUrl) : '')

  return (
    <section className="oc-page-frame oc-discussion oc-discussion--new">
      <div className="oc-module">
        <header className="oc-module__intro">
          <BackLink to={backHref}>返回讨论</BackLink>
          <h1>发起讨论</h1>
          <p>
            写下问题、观察或复核结果。第一行会成为列表里的标题，回复会沿着这条讨论继续长下去。
          </p>
        </header>
        <div className="oc-module__body">
          <DiscussionBodyForm
            label="讨论正文"
            action="发布讨论"
            pending={create.isPending}
            error={create.error}
            onSubmit={(body) => {
              create.mutate(body)
            }}
            extra={
              <Link className="oc-btn oc-btn--quiet" to={backHref}>
                <span className="oc-btn__label">取消</span>
              </Link>
            }
          >
            <SelectField
              id="discussion-topic"
              label="主题"
              optional
              value={topicId}
              options={[{ value: '', label: '不指定主题' }, ...topics.options]}
              onChange={setTopicId}
              hint={
                topicFromUrl
                  ? '从主题筛选进入时，已带入当前主题。'
                  : '主题帮助其他人找到这条讨论，可以稍后再补。'
              }
            />
            {topics.error && (
              <RequestProblem
                title="主题选项没有读到"
                error={topics.error}
                retry={topics.retry}
              />
            )}
          </DiscussionBodyForm>
        </div>
      </div>
    </section>
  )
}
