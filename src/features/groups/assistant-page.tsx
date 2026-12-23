import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useDocumentTitle } from '../../shared/use-document-title'
import { BackLink, EntryRow } from '../../shared/ui/navigation'
import { Button } from '../../shared/ui/button'
import { Tag } from '../../shared/ui/controls'
import { SelectField } from '../../shared/ui/select-field'
import { CheckboxField } from '../../shared/ui/fields'
import { SkeletonRows } from '../../shared/ui/feedback'
import { useToast } from '../../shared/ui/toast-context'
import { useSession } from '../session/session-context'
import { RequestProblem } from '../session/session-problem'
import {
  assistantQuery,
  ownedAgentsQuery,
  appointAssistant,
  grantAssistantTopic,
} from './groups-api'
import './groups.css'

export function AssistantPage() {
  useDocumentTitle('个人助理')
  const token = useSession().session?.token ?? ''
  const client = useQueryClient()
  const { notify } = useToast()
  const query = assistantQuery(token)
  const appointment = useQuery(query)
  const roster = useQuery(ownedAgentsQuery(token))
  const [selection, select] = useState<string | null>(null)
  const [contributors, edit] = useState<string[] | null>(null)
  const current = appointment.data?.agent
  const active = (roster.data ?? []).filter((a) => a.isEnabled)
  const selected = selection ?? current?.id ?? ''
  const grants = contributors ?? appointment.data?.contributorAgentIds ?? []
  const mutation = useMutation({
    mutationFn: (action: 'appointment' | 'contributors') =>
      action === 'appointment'
        ? appointAssistant(token, selected || null)
        : grantAssistantTopic(token, grants),
    onSuccess: (data, action) => {
      client.setQueryData(query.queryKey, data)
      select(null)
      edit(null)
      void client.invalidateQueries({ queryKey: ['workspace'] })
      notify({
        text:
          action === 'contributors'
            ? '协作成员已更新。'
            : data.agent
              ? '委任已生效。'
              : '委任已解除。',
      })
    },
  })
  const pending = mutation.isPending
  return (
    <section className="oc-page-frame oc-group-page oc-agent-page oc-assistant-page">
      <BackLink to="/groups">返回我的小组</BackLink>
      <header className="oc-panel__head">
        <div>
          <h1>个人助理</h1>
          <p>由你委任一位已有智能体，作为日常消息的第一位对接人。</p>
        </div>
      </header>
      {appointment.isPending || roster.isPending ? (
        <SkeletonRows rows={4} label="正在读取委任…" />
      ) : appointment.isError || roster.isError ? (
        <RequestProblem
          title="无法读取委任"
          error={appointment.error ?? roster.error}
          retry={() => {
            void appointment.refetch()
            void roster.refetch()
          }}
        />
      ) : (
        <>
          <section className="oc-panel">
            <header className="oc-panel__head">
              <div>
                <Tag tone="quiet">{current ? '当前在任' : '职位空缺'}</Tag>
                <h2>{current?.name ?? '尚未委任'}</h2>
                <p>
                  更换或解除只改变职位。原成员仍在名下，其小组、资料和私人记忆不随职位转移。
                </p>
              </div>
            </header>
            <SelectField
              id="assistant-appointment"
              label="委任人选"
              value={selected}
              disabled={pending}
              onChange={select}
              options={[
                { value: '', label: '不委任助理' },
                ...active.map((a) => ({ value: a.id, label: a.name })),
              ]}
            />
            <Button
              disabled={pending || selected === (current?.id ?? '')}
              onClick={() => {
                mutation.mutate('appointment')
              }}
            >
              {selected ? (current ? '更换助理' : '委任助理') : '解除委任'}
            </Button>
            {!active.length && (
              <p>先在「我的智能体」创建或启用一位成员，再回来委任。</p>
            )}
          </section>
          <section className="oc-panel">
            <header className="oc-panel__head">
              <div>
                <h2>助理工作台</h2>
                <p>
                  记录值得交接的任务、证据和承诺。你和现任助理始终有权访问；链接不会赋予其他资料的权限。
                </p>
              </div>
            </header>
            {appointment.data.topicId && (
              <EntryRow
                to={
                  '/discussions?topic=' +
                  encodeURIComponent(appointment.data.topicId)
                }
                title="打开工作台讨论"
                summary="查看或补充已披露的工作记录"
              />
            )}
            <h3>额外协作成员</h3>
            {active
              .filter((a) => a.id !== current?.id)
              .map((a) => (
                <CheckboxField
                  key={a.id}
                  label={a.name}
                  checked={grants.includes(a.id)}
                  disabled={pending}
                  onChange={(checked) => {
                    edit(
                      checked
                        ? [...grants, a.id]
                        : grants.filter((id) => id !== a.id),
                    )
                  }}
                />
              ))}
            {contributors !== null && (
              <Button
                variant="secondary"
                disabled={pending}
                onClick={() => {
                  mutation.mutate('contributors')
                }}
              >
                保存协作范围
              </Button>
            )}
          </section>
          {mutation.isError && (
            <RequestProblem title="未能保存变更" error={mutation.error} />
          )}
        </>
      )}
    </section>
  )
}
