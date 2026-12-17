import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { topicTree } from '../../shared/topic-tree'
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
  const [collapsed, setCollapsed] = useState<string[]>([])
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
  const tree = topicTree(topics)
  function visible(parent: string): KnowledgeTopic[] {
    return tree
      .children(parent)
      .flatMap((item) =>
        collapsed.includes(item.id) ? [item] : [item, ...visible(item.id)],
      )
  }
  return (
    <Dialog
      open
      title="团队知识"
      description="成员先看已发布文章的摘要，按需读取正文。自省和全局主题自动加入，子主题需单独选择。关联不改变阅读权限。"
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
            {visible('').map((topic) => (
              <li
                key={topic.id}
                style={{
                  paddingInlineStart:
                    String(Math.min(tree.path(topic).length - 1, 5)) + 'rem',
                }}
              >
                {tree.children(topic.id).length > 0 && (
                  <button
                    type="button"
                    aria-expanded={!collapsed.includes(topic.id)}
                    aria-label={'展开或收起' + topic.name}
                    onClick={() => {
                      setCollapsed((old) =>
                        old.includes(topic.id)
                          ? old.filter((id) => id !== topic.id)
                          : [...old, topic.id],
                      )
                    }}
                  >
                    {collapsed.includes(topic.id) ? '▸' : '▾'}
                  </button>
                )}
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
                  <span>
                    {topic.name}
                    <small aria-hidden="true">{topic.code}</small>
                  </span>
                  {!topic.isEnabled && '（已停用）'}
                </label>
                {tree.children(topic.id).length > 0 && (
                  <button
                    className="oc-knowledge-trigger"
                    type="button"
                    disabled={save.isPending}
                    onClick={() => {
                      const descendants = topics
                        .filter(
                          (t) =>
                            t.isEnabled && t.code.startsWith(topic.code + '.'),
                        )
                        .map((t) => t.id)
                      setIds((old) => [...new Set([...old, ...descendants])])
                    }}
                  >
                    选中子级
                  </button>
                )}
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
