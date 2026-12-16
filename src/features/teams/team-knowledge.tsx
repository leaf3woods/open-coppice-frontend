import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { readApi } from '../../shared/api'
import { Button } from '../../shared/ui/button'
import { Dialog } from '../../shared/ui/overlays'
import { useToast } from '../../shared/ui/toast-context'
import { RequestProblem } from '../session/session-problem'
import {
  teamsKeys,
  updateKnowledge,
  type KnowledgeTopic,
  type TeamDetails,
} from './teams-api'

export function TeamKnowledge({
  team,
  token,
  close,
}: {
  team: TeamDetails
  token: string
  close: () => void
}) {
  const client = useQueryClient()
  const { notify } = useToast()
  const linked = team.knowledgeTopics ?? []
  const [ids, setIds] = useState(() => linked.map((topic) => topic.id))
  const options = useQuery({
    queryKey: [...teamsKeys.all, 'knowledge-options'],
    queryFn: ({ signal }) =>
      readApi<KnowledgeTopic[]>('agent-team/knowledge-options', {
        token,
        signal,
      }),
  })
  const save = useMutation({
    mutationFn: () => updateKnowledge(team.id, ids, token),
    onSuccess: async (knowledgeTopics) => {
      client.setQueryData<TeamDetails>(
        teamsKeys.detail(team.id),
        (current) => current && { ...current, knowledgeTopics },
      )
      notify({ text: '团队知识已更新。' })
      close()
      await client.invalidateQueries({ queryKey: teamsKeys.lists() })
    },
  })
  const topics = [
    ...(options.data ?? []),
    ...linked.filter((topic) => !topic.isEnabled),
  ]
  return (
    <Dialog
      open
      title="团队知识"
      description="所有成员都会加载所选主题下已发布的文章。自省和全局自动加载。关联主题不会改变文章的访问权限。"
      onClose={() => {
        if (!save.isPending) close()
      }}
      actions={
        <>
          <Button variant="quiet" disabled={save.isPending} onClick={close}>
            取消
          </Button>
          <Button
            loading={save.isPending}
            disabled={!options.isSuccess}
            onClick={() => {
              save.mutate()
            }}
          >
            保存关联
          </Button>
        </>
      }
    >
      {options.isPending && <p role="status">正在加载主题…</p>}
      {options.isError && (
        <RequestProblem
          title="主题加载失败"
          error={options.error}
          retry={() => void options.refetch()}
        />
      )}
      {options.isSuccess &&
        (topics.length ? (
          <ul className="oc-topic-list">
            {topics.map((topic) => (
              <li key={topic.id}>
                <label>
                  <input
                    type="checkbox"
                    checked={ids.includes(topic.id)}
                    disabled={save.isPending}
                    onChange={(event) => {
                      const checked = event.target.checked
                      setIds((current) =>
                        checked
                          ? [...current, topic.id]
                          : current.filter((id) => id !== topic.id),
                      )
                    }}
                  />
                  {topic.name}
                  {!topic.isEnabled && '（已停用）'}
                </label>
                {topic.isEnabled && (
                  <Link
                    to={'/articles?topic=' + encodeURIComponent(topic.id)}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={'查看' + topic.name + '的文章'}
                  >
                    查看文章 ↗
                  </Link>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p>暂无可关联的主题。</p>
        ))}
      {save.isError && (
        <RequestProblem title="关联没有保存" error={save.error} />
      )}
    </Dialog>
  )
}
