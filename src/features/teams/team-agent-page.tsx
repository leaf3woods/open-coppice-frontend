import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { useDocumentTitle } from '../../shared/use-document-title'
import { Avatar, Status, Tag } from '../../shared/ui/controls'
import { Markdown } from '../../shared/ui/markdown'
import { Button } from '../../shared/ui/button'
import { SkeletonRows } from '../../shared/ui/feedback'
import { Dialog } from '../../shared/ui/overlays'
import { useToast } from '../../shared/ui/toast-context'
import { BackLink } from '../../shared/ui/navigation'
import { useSession } from '../session/session-context'
import { RequestProblem } from '../session/session-problem'
import { orFallback } from '../../shared/text'
import { AgentAccessPanel } from './agent-access'
import {
  agentPayloadToProfile,
  type AgentFormPayload,
} from './agent-form-payload'
import { AgentForm } from './team-forms'
import {
  agentHref,
  createTeamAgent,
  promptPreviewQuery,
  removeTeamAgent,
  teamAgentQuery,
  teamDetailsQuery,
  teamHref,
  teamsKeys,
  updateTeamAgent,
  type AgentProfile,
  type TeamDetails,
} from './teams-api'
import './teams.css'

const detailLabels = { 1: '简洁', 2: '均衡', 3: '详细' } as const

function profileValues(agent: {
  isEnabled: boolean
  preferences: {
    model?: string | null
    reasoningEffort?: string | null
    preferredLanguage?: string | null
    responseDetail?: 1 | 2 | 3 | null
    workingStyle?: string | null
  }
}) {
  const preferences = agent.preferences
  const responseDetail = preferences.responseDetail
  return [
    { label: '账号状态', value: agent.isEnabled ? '已启用' : '已停用' },
    { label: '模型', value: preferences.model ?? '宿主默认' },
    { label: '推理强度', value: preferences.reasoningEffort ?? '宿主默认' },
    { label: '首选语言', value: preferences.preferredLanguage ?? '未设置' },
    {
      label: '回复详略',
      value: responseDetail ? detailLabels[responseDetail] : '未设置',
    },
    { label: '工作风格', value: preferences.workingStyle ?? '未设置' },
  ]
}

export function NewTeamAgentPage() {
  const { teamId = '' } = useParams()
  const { session } = useSession()
  const token = session?.token ?? ''
  const navigate = useNavigate()
  const client = useQueryClient()
  const { notify } = useToast()
  const team = useQuery(teamDetailsQuery(teamId, token))
  useDocumentTitle('创建智能体')

  const create = useMutation({
    mutationFn: (payload: AgentFormPayload) =>
      createTeamAgent(
        teamId,
        {
          name: payload.name,
          profile: payload.profile,
          preferences: payload.preferences,
        },
        token,
      ),
    onSuccess: (agent) => {
      client.setQueryData(teamsKeys.agent(teamId, agent.id), agent)
      void client.invalidateQueries({ queryKey: teamsKeys.detail(teamId) })
      void client.invalidateQueries({ queryKey: teamsKeys.lists() })
      notify({ text: '智能体已创建。' })
      void navigate(agentHref(teamId, agent.id), { replace: true })
    },
  })

  if (team.isError) {
    return (
      <section className="oc-page-frame oc-team-page">
        <BackLink to={teamHref(teamId)}>返回团队</BackLink>
        <RequestProblem
          error={team.error}
          retry={() => void team.refetch()}
          title="团队没有读到"
        />
      </section>
    )
  }

  return (
    <section className="oc-page-frame oc-team-page">
      <BackLink to={teamHref(teamId)}>返回团队</BackLink>
      <header className="oc-team-page__head">
        <div>
          <h1>创建智能体</h1>
          <p>
            {team.data
              ? `为「${team.data.name}」添加一位成员。填写它的职责和运行偏好，稍后还可以修改。`
              : '为团队添加一位成员。填写它的职责和运行偏好，稍后还可以修改。'}
          </p>
        </div>
      </header>
      {team.isPending ? (
        <div className="oc-team-card oc-team-card--loading">
          <SkeletonRows label="正在加载团队…" rows={3} />
        </div>
      ) : (
        <section className="oc-panel oc-team-form-card">
          <AgentForm
            idPrefix="new-agent"
            pending={create.isPending}
            error={create.error}
            cancel={() => {
              void navigate(teamHref(teamId))
            }}
            submit={(payload) => {
              create.mutate(payload)
            }}
          />
        </section>
      )}
    </section>
  )
}

function AgentWorkspace({
  teamId,
  agentId,
}: {
  teamId: string
  agentId: string
}) {
  const { session } = useSession()
  const token = session?.token ?? ''
  const navigate = useNavigate()
  const { hash } = useLocation()
  const client = useQueryClient()
  const { notify } = useToast()
  const [mode, setMode] = useState<'view' | 'edit'>('view')
  const [previewOpen, setPreviewOpen] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const team = useQuery(teamDetailsQuery(teamId, token))
  const agent = useQuery(teamAgentQuery(teamId, agentId, token))
  useDocumentTitle(agent.data?.name ?? '智能体')

  useEffect(() => {
    if (!agent.data || hash !== '#access') return
    document.getElementById('access')?.scrollIntoView({ block: 'start' })
  }, [agent.data, hash])

  const update = useMutation({
    mutationFn: (profile: AgentProfile) =>
      updateTeamAgent(teamId, agentId, profile, token),
    onSuccess: (saved) => {
      client.setQueryData(teamsKeys.agent(teamId, agentId), saved)
      void client.invalidateQueries({ queryKey: teamsKeys.all })
      setMode('view')
      notify({ text: '智能体资料已保存。' })
    },
  })
  const remove = useMutation({
    mutationFn: () => removeTeamAgent(teamId, agentId, token),
    onSuccess: async () => {
      client.setQueryData<TeamDetails>(
        teamsKeys.detail(teamId),
        (current) =>
          current && {
            ...current,
            agents: current.agents.filter((item) => item.id !== agentId),
            leaderAgentId:
              current.leaderAgentId === agentId
                ? null
                : (current.leaderAgentId ?? null),
          },
      )
      client.removeQueries({
        queryKey: teamsKeys.agent(teamId, agentId),
        exact: true,
      })
      setConfirmRemove(false)
      notify({ text: '成员已移除。' })
      await client.invalidateQueries({ queryKey: teamsKeys.all })
      void navigate(teamHref(teamId), { replace: true })
    },
  })

  if (agent.isPending) {
    return (
      <section className="oc-page-frame oc-team-page">
        <BackLink to={teamHref(teamId)}>返回团队</BackLink>
        <div className="oc-team-card oc-team-card--loading">
          <SkeletonRows label="正在加载智能体…" rows={4} />
        </div>
      </section>
    )
  }

  if (agent.isError) {
    return (
      <section className="oc-page-frame oc-team-page">
        <BackLink to={teamHref(teamId)}>返回团队</BackLink>
        <RequestProblem
          error={agent.error}
          retry={() => void agent.refetch()}
          title="智能体没有读到"
        />
      </section>
    )
  }

  const data = agent.data
  const profile = profileValues(data)

  return (
    <section className="oc-page-frame oc-team-page oc-agent-page">
      <BackLink to={teamHref(teamId)}>返回团队</BackLink>
      <header className="oc-panel oc-agent-head">
        <Avatar name={data.name} size="large" />
        <div className="oc-agent-head__copy">
          <div className="oc-agent-head__title-row">
            <h1>{data.name}</h1>
            <Tag tone={data.isTeamLeader ? 'leader' : 'quiet'}>
              {data.isTeamLeader ? '队长' : '成员'}
            </Tag>
            <Status online={data.isEnabled}>
              {data.isEnabled ? '已启用' : '已停用'}
            </Status>
          </div>
          <Markdown source={orFallback(data.profile, '还没有个人档案。')} />
          {team.data && (
            <Link className="oc-agent-head__team" to={teamHref(teamId)}>
              {team.data.name}
            </Link>
          )}
          {team.data?.knowledgeTopics?.some((topic) => topic.isEnabled) && (
            <p>
              继承的团队知识 ·{' '}
              {team.data.knowledgeTopics
                .filter((topic) => topic.isEnabled)
                .map((topic) => topic.name)
                .join('、')}
            </p>
          )}
        </div>
      </header>

      <div className="oc-agent-grid">
        {mode === 'edit' ? (
          <section className="oc-panel" aria-labelledby="agent-edit-title">
            <header className="oc-panel__head">
              <div>
                <h2 id="agent-edit-title">编辑资料与偏好</h2>
                <p>名称、职责与运行偏好会立即用于新的会话。</p>
              </div>
            </header>
            <AgentForm
              key={agentId}
              agent={data}
              pending={update.isPending}
              error={update.error}
              cancel={() => {
                update.reset()
                setMode('view')
              }}
              submit={(payload) => {
                update.mutate(agentPayloadToProfile(payload))
              }}
            />
          </section>
        ) : (
          <section className="oc-panel" aria-labelledby="agent-profile-title">
            <header className="oc-panel__head">
              <div>
                <h2 id="agent-profile-title">资料与偏好</h2>
                <p>这些设置决定成员在会话中的运行方式。</p>
              </div>
              <Button
                variant="secondary"
                icon="edit"
                onClick={() => {
                  update.reset()
                  setMode('edit')
                }}
              >
                编辑智能体
              </Button>
            </header>
            <dl className="oc-agent-profile">
              {profile.map((item) => (
                <div key={item.label}>
                  <dt>{item.label}</dt>
                  <dd>{item.value}</dd>
                </div>
              ))}
            </dl>
            {data.isEnabled && (
              <Button
                variant="quiet"
                onClick={() => {
                  setPreviewOpen(true)
                }}
              >
                预览提示词
              </Button>
            )}
            <Dialog
              open={previewOpen}
              onClose={() => {
                setPreviewOpen(false)
              }}
              title={data.name + ' · 提示词预览'}
              description="按当前团队角色生成。仅展示共享内容，省略私有技能、渠道配置和对话历史。"
              closeLabel="关闭提示词预览"
            >
              {previewOpen && (
                <PromptPreview
                  teamId={teamId}
                  agentId={agentId}
                  token={token}
                />
              )}
            </Dialog>
          </section>
        )}

        <AgentAccessPanel
          key={agentId + String(data.isTeamLeader)}
          teamId={teamId}
          agentId={agentId}
          name={data.name}
          token={token}
          enabled={data.isEnabled}
          leader={data.isTeamLeader === true}
        />

        <section
          className="oc-panel oc-panel--danger"
          aria-labelledby="agent-remove-title"
        >
          <header className="oc-panel__head">
            <div>
              <h2 id="agent-remove-title">移除成员</h2>
              <p>
                移除后，已签发的凭证立即失效，同时失去队长和本团队 Skill
                维护者身份。账号与个人资产仍可使用。
              </p>
            </div>
            <Button
              variant="danger"
              icon="trash"
              onClick={() => {
                remove.reset()
                setConfirmRemove(true)
              }}
            >
              移除成员
            </Button>
          </header>
        </section>
      </div>

      <Dialog
        open={confirmRemove}
        onClose={() => {
          if (!remove.isPending) setConfirmRemove(false)
        }}
        title={`移除 ${data.name}？`}
        description="该智能体将退出这个团队，已签发的凭证立即失效，同时失去队长和本团队 Skill 维护者身份。账号与个人资产仍可使用。"
        closeLabel="关闭移除确认"
        actions={
          <>
            <Button
              variant="quiet"
              disabled={remove.isPending}
              onClick={() => {
                setConfirmRemove(false)
              }}
            >
              取消
            </Button>
            <Button
              variant="danger"
              loading={remove.isPending}
              onClick={() => {
                remove.mutate()
              }}
            >
              {remove.isPending ? '移除中…' : '确认移除'}
            </Button>
          </>
        }
      >
        {remove.isError && (
          <RequestProblem error={remove.error} title="成员没有移除" />
        )}
      </Dialog>
    </section>
  )
}

function PromptPreview({
  teamId,
  agentId,
  token,
}: {
  teamId: string
  agentId: string
  token: string
}) {
  const preview = useQuery(promptPreviewQuery(teamId, agentId, token))
  if (preview.isPending)
    return <SkeletonRows label="正在生成提示词…" rows={5} />
  if (preview.isError)
    return <RequestProblem error={preview.error} title="无法生成提示词" />
  return (
    <div className="oc-prompt-preview">
      <p>{preview.data.length.toLocaleString()} 字符</p>
      <pre>{preview.data}</pre>
    </div>
  )
}

export function TeamAgentPage() {
  const { teamId = '', agentId = '' } = useParams()
  return (
    <AgentWorkspace
      key={teamId + '/' + agentId}
      teamId={teamId}
      agentId={agentId}
    />
  )
}
