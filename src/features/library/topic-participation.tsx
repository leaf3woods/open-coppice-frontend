import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { readApi } from '../../shared/api'
import { Button } from '../../shared/ui/button'
import { CheckboxField, TextAreaField } from '../../shared/ui/fields'
import { Dialog } from '../../shared/ui/overlays'
import { SelectField } from '../../shared/ui/select-field'
import { useToast } from '../../shared/ui/toast-context'
import { RequestProblem } from '../session/session-problem'

interface Participant {
  id: string
  name: string
  following: boolean
  canMaintain: boolean
}

interface Participation {
  groups: Participant[]
  agents: Participant[]
  canAssign: boolean
  assignment: {
    groupId: string | null
    agentId: string | null
    instructions: string | null
    repositories: string[]
  } | null
}

export function TopicParticipation({
  id,
  token,
}: {
  id: string
  token: string
}) {
  const [open, setOpen] = useState(false)
  const path = 'agent-group/topics/' + id + '/participation'
  const result = useQuery({
    queryKey: ['workspace', 'groups', 'participation', id],
    queryFn: ({ signal }) => readApi<Participation>(path, { token, signal }),
    enabled: open,
    gcTime: 0,
  })
  const client = useQueryClient()
  const { notify } = useToast()
  const save = useMutation({
    mutationFn: (body: object) =>
      readApi<Participation>(path, { token, method: 'PUT', body }),
    onSuccess: async (saved) => {
      client.setQueryData(['workspace', 'groups', 'participation', id], saved)
      setOpen(false)
      notify({ text: '主题设置已保存。' })
      await client.invalidateQueries({ queryKey: ['workspace', 'groups'] })
    },
  })
  return (
    <>
      <Button
        variant="quiet"
        onClick={() => {
          save.reset()
          setOpen(true)
        }}
      >
        维护与关注
      </Button>
      {open && (
        <Dialog
          open
          size="form"
          title="维护与关注"
          onClose={() => {
            if (!save.isPending) setOpen(false)
          }}
          description="维护者负责接手关联仓库的新对话。关注会加入知识索引，不会授予仓库访问权。"
        >
          {result.isPending ? (
            <p role="status">正在加载…</p>
          ) : result.isError ? (
            <RequestProblem
              title="无法读取主题设置"
              error={result.error}
              retry={() => void result.refetch()}
            />
          ) : (
            <ParticipationForm
              data={result.data}
              submit={save.mutate}
              pending={save.isPending}
            />
          )}
          {save.isError && (
            <RequestProblem title="无法保存主题设置" error={save.error} />
          )}
        </Dialog>
      )}
    </>
  )
}

function ParticipationForm({
  data,
  submit,
  pending,
}: {
  data: Participation
  submit: (body: object) => void
  pending: boolean
}) {
  const { assignment, groups, agents } = data
  const [maintainer, setMaintainer] = useState(
    assignment?.groupId
      ? 'group/' + assignment.groupId
      : assignment?.agentId
        ? 'agent/' + assignment.agentId
        : '',
  )
  const [following, setFollowing] = useState(() =>
    [...groups, ...agents]
      .filter((item) => item.following)
      .map((item) => item.id),
  )
  const ids = (items: Participant[]) =>
    items.filter((item) => following.includes(item.id)).map((item) => item.id)
  const [kind, target] = maintainer.split('/')
  const followers = (items: Participant[], label: string) =>
    items.length > 0 && (
      <section>
        <h3>{label}</h3>
        {items.map((item) => (
          <CheckboxField
            key={item.id}
            label={item.name}
            checked={following.includes(item.id)}
            disabled={pending}
            onChange={(checked) => {
              setFollowing((current) =>
                checked
                  ? [...current, item.id]
                  : current.filter((id) => id !== item.id),
              )
            }}
          />
        ))}
      </section>
    )
  return (
    <form
      className="oc-topic-editor"
      onSubmit={(event) => {
        event.preventDefault()
        const fields = new FormData(event.currentTarget)
        function text(name: string) {
          const value = fields.get(name)
          return typeof value === 'string' ? value.trim() : ''
        }
        submit({
          followingGroupIds: ids(groups),
          followingAgentIds: ids(agents),
          assignment: data.canAssign
            ? {
                groupId: kind === 'group' ? target : null,
                agentId: kind === 'agent' ? target : null,
                repositories: text('repositories')
                  .split(/\r?\n/)
                  .map((line) => line.trim())
                  .filter(Boolean),
                instructions: text('instructions') || null,
              }
            : null,
        })
      }}
    >
      {assignment && (
        <>
          <SelectField
            id="topic-maintainer"
            label="维护者"
            value={maintainer}
            onChange={setMaintainer}
            options={[
              { value: '', label: '暂不指定' },
              ...groups.map((g) => ({
                value: 'group/' + g.id,
                label: '小组 · ' + g.name,
              })),
              ...agents
                .filter((a) => a.canMaintain || a.id === assignment.agentId)
                .map((a) => ({
                  value: 'agent/' + a.id,
                  label: '独立智能体 · ' + a.name,
                })),
            ]}
          />
          <TextAreaField
            id="topic-remotes"
            name="repositories"
            label="Git 仓库"
            optional
            rows={3}
            defaultValue={assignment.repositories.join('\n')}
            hint="每行一个地址，最多 32 个。支持 HTTPS、SSH 和 host/owner/repo。请勿填写凭据。"
          />
          <TextAreaField
            id="topic-instructions"
            name="instructions"
            label="主题工作要求"
            optional
            rows={4}
            maxLength={8000}
            defaultValue={assignment.instructions ?? ''}
          />
          {!maintainer && (
            <p>
              绑定仓库或填写工作要求前，请先指定维护者。解除维护时请清空这两项。
            </p>
          )}
        </>
      )}
      {followers(groups, '关注的小组')}
      {followers(agents, '关注的智能体')}
      {!groups.length && !agents.length && <p>请先创建小组或独立智能体。</p>}
      <Button type="submit" loading={pending}>
        保存设置
      </Button>
    </form>
  )
}
