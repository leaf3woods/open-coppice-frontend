import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router'
import { useDocumentTitle } from '../../shared/use-document-title'
import { Avatar, Status, Tag } from '../../shared/ui/controls'
import { Markdown } from '../../shared/ui/markdown'
import { Button } from '../../shared/ui/button'
import { buttonClassName } from '../../shared/ui/button-class'
import { SkeletonRows } from '../../shared/ui/feedback'
import { Icon } from '../../shared/ui/icon'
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
import { AgentProfileDetails } from './agent-profile-details'
import { AgentForm } from './team-forms'
import {
  readAgentEntry,
  teamCardHref,
  type AgentEntry,
} from './team-navigation'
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

export function NewTeamAgentPage() {
  const { teamId = '' } = useParams()
  const { session } = useSession()
  const token = session?.token ?? ''
  const navigate = useNavigate()
  const entry = readAgentEntry(useLocation().state)
  const backHref =
    entry.listPage === undefined
      ? teamHref(teamId)
      : '/teams' + (entry.listPage > 1 ? '?page=' + String(entry.listPage) : '')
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
      void navigate(agentHref(teamId, agent.id), {
        replace: true,
        state: entry,
      })
    },
  })

  if (team.isError) {
    return (
      <section className="oc-page-frame oc-team-page">
        <BackLink to={backHref} replace>
          返回团队
        </BackLink>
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
      <BackLink to={backHref} replace>
        返回团队
      </BackLink>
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
              void navigate(backHref, { replace: true })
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

type AgentMode = 'view' | 'edit' | 'access'

function AgentWorkspace({
  teamId,
  agentId,
  mode,
}: {
  teamId: string
  agentId: string
  mode: AgentMode
}) {
  const { session } = useSession()
  const token = session?.token ?? ''
  const navigate = useNavigate()
  const client = useQueryClient()
  const { notify } = useToast()
  const [confirmRemove, setConfirmRemove] = useState(false)
  const entry = readAgentEntry(useLocation().state)
  const home = agentHref(teamId, agentId)
  const cardHref = teamCardHref(teamId, agentId, entry.listPage)
  const returnsToProfile =
    mode === 'edit' ||
    (mode === 'access' && (!entry.fromCard || entry.fromProfile === true))
  const backHref = returnsToProfile ? home : cardHref
  const backLabel = returnsToProfile ? '返回智能体' : '返回团队'
  const fromProfile: AgentEntry = { ...entry, fromProfile: true }
  const team = useQuery({
    ...teamDetailsQuery(teamId, token),
    enabled: mode === 'view',
  })
  const agent = useQuery({
    ...teamAgentQuery(teamId, agentId, token),
    refetchOnMount: mode === 'access' ? 'always' : true,
  })
  const modeLabel =
    mode === 'edit' ? '编辑资料' : mode === 'access' ? '管理授权' : ''
  const name = agent.data?.name ?? '智能体'
  useDocumentTitle(modeLabel ? modeLabel + ' · ' + name : name)

  function closeEdit() {
    if (entry.fromProfile) void navigate(-1)
    else void navigate(home, { replace: true, state: entry })
  }

  const update = useMutation({
    mutationFn: (profile: AgentProfile) =>
      updateTeamAgent(teamId, agentId, profile, token),
    onSuccess: (saved) => {
      client.setQueryData(teamsKeys.agent(teamId, agentId), saved)
      void client.invalidateQueries({ queryKey: teamsKeys.all })
      closeEdit()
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
      void navigate(teamCardHref(teamId, undefined, entry.listPage), {
        replace: true,
      })
    },
  })

  if (agent.isPending) {
    return (
      <section className="oc-page-frame oc-team-page">
        <BackLink to={backHref} state={entry} replace>
          {backLabel}
        </BackLink>
        <div className="oc-team-card oc-team-card--loading">
          <SkeletonRows label="正在加载智能体…" rows={4} />
        </div>
      </section>
    )
  }

  if (agent.isError) {
    return (
      <section className="oc-page-frame oc-team-page">
        <BackLink to={backHref} state={entry} replace>
          {backLabel}
        </BackLink>
        <RequestProblem
          error={agent.error}
          retry={() => void agent.refetch()}
          title="智能体没有读到"
        />
      </section>
    )
  }

  const data = agent.data
  const knowledge = team.data?.knowledgeTopics?.filter(
    (topic) => topic.isEnabled,
  )

  return (
    <section
      className="oc-page-frame oc-team-page oc-agent-page"
      data-mode={mode}
    >
      <BackLink to={backHref} state={entry} replace>
        {backLabel}
      </BackLink>
      <header className="oc-agent-head">
        <Avatar name={data.name} size="large" />
        <div className="oc-agent-head__copy">
          <div className="oc-agent-head__title-row">
            <h1>{modeLabel ? modeLabel + ' · ' + data.name : data.name}</h1>
            <Tag tone={data.isTeamLeader ? 'leader' : 'quiet'}>
              {data.isTeamLeader ? '队长' : '成员'}
            </Tag>
            <Status online={data.isEnabled}>
              {data.isEnabled ? '已启用' : '已停用'}
            </Status>
          </div>
          {team.data && <p>所属团队 · {team.data.name}</p>}
        </div>
      </header>

      <div className="oc-agent-workspace">
        {mode === 'edit' ? (
          <section className="oc-panel" aria-labelledby="agent-edit-title">
            <header className="oc-panel__head">
              <div>
                <h2 id="agent-edit-title">资料与运行偏好</h2>
                <p>名称、职责与运行偏好会立即用于新的会话。</p>
              </div>
            </header>
            <AgentForm
              key={agentId}
              agent={data}
              pending={update.isPending}
              error={update.error}
              cancel={closeEdit}
              submit={(payload) => {
                update.mutate(agentPayloadToProfile(payload))
              }}
            />
          </section>
        ) : mode === 'access' ? (
          <AgentAccessPanel
            key={agentId + String(data.isTeamLeader)}
            teamId={teamId}
            agentId={agentId}
            name={data.name}
            token={token}
            enabled={data.isEnabled}
            leader={data.isTeamLeader === true}
            refreshing={agent.isFetching}
            refresh={() => {
              void agent.refetch()
            }}
          />
        ) : (
          <>
            <section className="oc-panel" aria-labelledby="agent-profile-title">
              <header className="oc-panel__head">
                <div>
                  <h2 id="agent-profile-title">个人档案</h2>
                </div>
                <div className="oc-agent-profile-actions">
                  <Link
                    className={buttonClassName('secondary')}
                    to={home + '/edit'}
                    state={fromProfile}
                  >
                    <Icon name="edit" size={16} />
                    <span className="oc-btn__label">编辑资料</span>
                  </Link>
                  <Link
                    className={buttonClassName('quiet')}
                    to={home + '/access'}
                    state={fromProfile}
                  >
                    <Icon name="key" size={16} />
                    <span className="oc-btn__label">管理授权</span>
                  </Link>
                </div>
              </header>
              <Markdown source={orFallback(data.profile, '还没有个人档案。')} />
            </section>
            <section
              className="oc-panel"
              aria-labelledby="agent-settings-title"
            >
              <header className="oc-panel__head">
                <h2 id="agent-settings-title">运行偏好</h2>
              </header>
              <AgentProfileDetails
                agent={data}
                description="按当前团队角色生成。仅展示共享内容，省略私有技能、渠道配置和对话历史。"
                previewQuery={promptPreviewQuery(teamId, agentId, token)}
              />
              {Boolean(knowledge?.length) && (
                <p className="oc-agent-knowledge">
                  团队知识 · {knowledge?.map((topic) => topic.name).join('、')}
                </p>
              )}
            </section>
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
          </>
        )}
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

function AgentPage({ mode }: { mode: AgentMode }) {
  const { teamId = '', agentId = '' } = useParams()
  const location = useLocation()
  if (mode === 'view' && location.hash === '#access') {
    return (
      <Navigate
        to={agentHref(teamId, agentId) + '/access'}
        state={readAgentEntry(location.state)}
        replace
      />
    )
  }
  return (
    <AgentWorkspace
      key={teamId + '/' + agentId + '/' + mode}
      teamId={teamId}
      agentId={agentId}
      mode={mode}
    />
  )
}

export function TeamAgentPage() {
  return <AgentPage mode="view" />
}

export function EditTeamAgentPage() {
  return <AgentPage mode="edit" />
}

export function TeamAgentAccessPage() {
  return <AgentPage mode="access" />
}
