import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { readApi } from '../../shared/api'
import { useDocumentTitle } from '../../shared/use-document-title'
import { SelectField } from '../../shared/ui/controls'
import { BackLink } from '../../shared/ui/navigation'
import { useSession } from '../session/session-context'
import { listTopicOptions, type Post, type Topic } from '../library/library-api'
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

  const topicChoices = useQuery({
    queryKey: ['workspace', 'topic-options'],
    queryFn: ({ signal }) => listTopicOptions(token, signal),
  })
  const currentTopic = useQuery({
    enabled: Boolean(topicId),
    queryKey: ['workspace', 'topic', topicId],
    queryFn: ({ signal }) =>
      readApi<Topic>('forum/topic/' + encodeURIComponent(topicId), {
        token,
        signal,
      }),
  })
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

  const topics = topicChoices.data ?? []
  const options = [
    { value: '', label: '不指定主题' },
    ...(topicId && !topics.some((topic) => topic.id === topicId)
      ? [
          {
            value: topicId,
            label: currentTopic.data?.name ?? '当前主题',
          },
        ]
      : []),
    ...topics.map((topic) => ({ value: topic.id, label: topic.name })),
  ]
  const backHref =
    '/discussions' +
    (topicFromUrl ? '?topic=' + encodeURIComponent(topicFromUrl) : '')

  return (
    <section className="oc-discussion oc-discussion--new">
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
              options={options}
              onChange={setTopicId}
              hint={
                topicFromUrl
                  ? '从主题筛选进入时，已带入当前主题。'
                  : '主题帮助其他人找到这条讨论，可以稍后再补。'
              }
            />
          </DiscussionBodyForm>
        </div>
      </div>
    </section>
  )
}
