import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router'
import { Button } from '../../shared/ui/button'
import { buttonClassName } from '../../shared/ui/button-class'
import { CheckboxField } from '../../shared/ui/fields'
import { SkeletonRows } from '../../shared/ui/feedback'
import { Dialog } from '../../shared/ui/overlays'
import { useToast } from '../../shared/ui/toast-context'
import {
  assistantQuery,
  grantAssistantTopic,
  ownedAgentsQuery,
} from '../groups/groups-api'
import { RequestProblem } from '../session/session-problem'

export function AssistantWorkspace({
  token,
  topicId,
}: {
  token: string
  topicId: string
}) {
  const client = useQueryClient()
  const { notify } = useToast()
  const query = assistantQuery(token)
  const appointment = useQuery(query)
  const [draft, setDraft] = useState<string[] | null>(null)
  const roster = useQuery({
    ...ownedAgentsQuery(token),
    enabled: draft !== null,
  })
  const grant = useMutation({
    retry: false,
    mutationFn: (ids: string[]) => grantAssistantTopic(token, ids),
    onSuccess: (data) => {
      client.setQueryData(query.queryKey, data)
      setDraft(null)
      notify({ text: '协作成员已更新。' })
      void client.invalidateQueries({ queryKey: ['workspace'] })
    },
  })
  const work = appointment.data
  if (appointment.isError)
    return (
      <Button variant="quiet" onClick={() => void appointment.refetch()}>
        重试助理工作台
      </Button>
    )
  if (!work?.topicId) return null
  if (topicId !== work.topicId)
    return (
      <Link
        className={buttonClassName('quiet')}
        to={'/discussions?topic=' + encodeURIComponent(work.topicId)}
      >
        助理工作台
      </Link>
    )
  const contributors = work.contributorAgentIds ?? []
  const active = (roster.data ?? []).filter(
    (agent) => agent.isEnabled && agent.id !== work.agent?.id,
  )
  const changed =
    draft !== null &&
    (draft.length !== contributors.length ||
      draft.some((id) => !contributors.includes(id)))
  return (
    <>
      <Button
        variant="quiet"
        onClick={() => {
          grant.reset()
          setDraft([...contributors])
        }}
      >
        协作成员
      </Button>
      <Dialog
        open={draft !== null}
        size="form"
        title="助理工作台 · 协作成员"
        description="你和现任助理始终有权访问此工作台。可额外邀请其他成员参与交接记录，不会授予其他资料的权限。"
        onClose={() => {
          if (!grant.isPending) setDraft(null)
        }}
        actions={
          <>
            <Button
              variant="quiet"
              disabled={grant.isPending}
              onClick={() => {
                setDraft(null)
              }}
            >
              取消
            </Button>
            <Button
              disabled={!changed || !roster.isSuccess}
              loading={grant.isPending}
              onClick={() => {
                if (draft !== null) grant.mutate(draft)
              }}
            >
              保存协作范围
            </Button>
          </>
        }
      >
        {roster.isPending ? (
          <SkeletonRows rows={3} label="正在读取成员…" />
        ) : roster.isError ? (
          <RequestProblem
            error={roster.error}
            retry={() => void roster.refetch()}
            title="无法读取成员"
          />
        ) : (
          <div className="oc-assistant-contributors">
            {work.agent && <p>现任助理：{work.agent.name}</p>}
            {active.length === 0 && <p>暂无其他启用成员。</p>}
            {active.map((agent) => (
              <CheckboxField
                key={agent.id}
                label={agent.name}
                disabled={grant.isPending}
                checked={draft?.includes(agent.id) ?? false}
                onChange={(checked) => {
                  setDraft((previous) =>
                    checked
                      ? [...(previous ?? []), agent.id]
                      : (previous ?? []).filter((id) => id !== agent.id),
                  )
                }}
              />
            ))}
          </div>
        )}
        {grant.isError && (
          <RequestProblem error={grant.error} title="未能保存协作范围" />
        )}
      </Dialog>
    </>
  )
}
