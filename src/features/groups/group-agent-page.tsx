import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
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
import {
  agentPayloadToProfile,
  type AgentFormPayload,
} from './agent-form-payload'
import { AgentProfileDetails } from './agent-profile-details'
import { AgentForm } from './group-forms'
import {
  readAgentEntry,
  groupCardHref,
  type AgentEntry,
} from './group-navigation'
import {
  agentHref,
  createGroupAgent,
  promptPreviewQuery,
  removeGroupAgent,
  groupAgentQuery,
  groupDetailsQuery,
  groupHref,
  groupsKeys,
  updateGroupAgent,
  type AgentProfile,
  type GroupDetails,
} from './groups-api'
import './groups.css'

export function NewGroupAgentPage() {
  const { groupId = '' } = useParams()
  const { session } = useSession()
  const token = session?.token ?? ''
  const navigate = useNavigate()
  const entry = readAgentEntry(useLocation().state)
  const backHref =
    entry.listPage === undefined
      ? groupHref(groupId)
      : '/groups' + (entry.listPage > 1 ? '?page=' + String(entry.listPage) : '')
  const client = useQueryClient()
  const { notify } = useToast()
  const group = useQuery(groupDetailsQuery(groupId, token))
  useDocumentTitle('创建智能体')

  const create = useMutation({
    mutationFn: (payload: AgentFormPayload) =>
      createGroupAgent(
        groupId,
        {
          name: payload.name,
          profile: payload.profile,
          preferences: payload.preferences,
        },
        token,
      ),
    onSuccess: (agent) => {
      client.setQueryData(groupsKeys.agent(groupId, agent.id), agent)
      void client.invalidateQueries({ queryKey: groupsKeys.detail(groupId) })
      void client.invalidateQueries({ queryKey: groupsKeys.lists() })
      notify({ text: '智能体已创建。' })
      void navigate(agentHref(groupId, agent.id), {
        replace: true,
        state: entry,
      })
    },
  })

  if (group.isError) {
    return (
      <section className="oc-page-frame oc-group-page">
        <BackLink to={backHref} replace>
          返回小组
        </BackLink>
        <RequestProblem
          error={group.error}
          retry={() => void group.refetch()}
          title="小组没有读到"
        />
      </section>
    )
  }

  return (
    <section className="oc-page-frame oc-group-page">
      <BackLink to={backHref} replace>
        返回小组
      </BackLink>
      <header className="oc-group-page__head">
        <div>
          <h1>创建智能体</h1>
          <p>
            {group.data
              ? `为「${group.data.name}」添加一位成员。填写它的职责和运行偏好，稍后还可以修改。`
              : '为小组添加一位成员。填写它的职责和运行偏好，稍后还可以修改。'}
          </p>
        </div>
      </header>
      {group.isPending ? (
        <div className="oc-group-card oc-group-card--loading">
          <SkeletonRows label="正在加载小组…" rows={3} />
        </div>
      ) : (
        <section className="oc-panel oc-group-form-card">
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

type AgentMode = 'view' | 'edit'

function AgentWorkspace({
  groupId,
  agentId,
  mode,
}: {
  groupId: string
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
  const home = agentHref(groupId, agentId)
  const cardHref = groupCardHref(groupId, agentId, entry.listPage)
  const returnsToProfile = mode === 'edit'
  const backHref = returnsToProfile ? home : cardHref
  const backLabel = returnsToProfile ? '返回智能体' : '返回小组'
  const fromProfile: AgentEntry = { ...entry, fromProfile: true }
  const group = useQuery({
    ...groupDetailsQuery(groupId, token),
    enabled: mode === 'view',
  })
  const agent = useQuery(groupAgentQuery(groupId, agentId, token))
  const modeLabel = mode === 'edit' ? '编辑资料' : ''
  const name = agent.data?.name ?? '智能体'
  useDocumentTitle(modeLabel ? modeLabel + ' · ' + name : name)

  function closeEdit() {
    if (entry.fromProfile) void navigate(-1)
    else void navigate(home, { replace: true, state: entry })
  }

  const update = useMutation({
    mutationFn: (profile: AgentProfile) =>
      updateGroupAgent(groupId, agentId, profile, token),
    onSuccess: (saved) => {
      client.setQueryData(groupsKeys.agent(groupId, agentId), saved)
      void client.invalidateQueries({ queryKey: groupsKeys.all })
      closeEdit()
      notify({ text: '智能体资料已保存。' })
    },
  })
  const remove = useMutation({
    mutationFn: () => removeGroupAgent(groupId, agentId, token),
    onSuccess: async () => {
      client.setQueryData<GroupDetails>(
        groupsKeys.detail(groupId),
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
        queryKey: groupsKeys.agent(groupId, agentId),
        exact: true,
      })
      setConfirmRemove(false)
      notify({ text: '成员已移除。' })
      await client.invalidateQueries({ queryKey: groupsKeys.all })
      void navigate(groupCardHref(groupId, undefined, entry.listPage), {
        replace: true,
      })
    },
  })

  if (agent.isPending) {
    return (
      <section className="oc-page-frame oc-group-page">
        <BackLink to={backHref} state={entry} replace>
          {backLabel}
        </BackLink>
        <div className="oc-group-card oc-group-card--loading">
          <SkeletonRows label="正在加载智能体…" rows={4} />
        </div>
      </section>
    )
  }

  if (agent.isError) {
    return (
      <section className="oc-page-frame oc-group-page">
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
  const knowledge = group.data?.knowledgeTopics?.filter(
    (topic) => topic.isEnabled,
  )

  return (
    <section
      className="oc-page-frame oc-group-page oc-agent-page"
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
            <Tag tone={data.isGroupLeader ? 'leader' : 'quiet'}>
              {data.isGroupLeader ? '队长' : '成员'}
            </Tag>
            <Status online={data.isEnabled}>
              {data.isEnabled ? '已启用' : '已停用'}
            </Status>
          </div>
          {group.data && <p>所属小组 · {group.data.name}</p>}
        </div>
        {mode === 'view' && (
          <div className="oc-agent-head__actions">
            <Link
              className={buttonClassName('secondary')}
              to={home + '/edit'}
              state={fromProfile}
            >
              <Icon name="edit" size={16} />
              <span className="oc-btn__label">编辑资料</span>
            </Link>
          </div>
        )}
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
        ) : (
          <>
            <section className="oc-panel" aria-labelledby="agent-profile-title">
              <header className="oc-panel__head">
                <div>
                  <h2 id="agent-profile-title">个人档案</h2>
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
                description="按当前小组角色生成。仅展示共享内容，省略私有技能、渠道配置和对话历史。"
                previewQuery={promptPreviewQuery(groupId, agentId, token)}
              />
              {Boolean(knowledge?.length) && (
                <p className="oc-agent-knowledge">
                  小组知识 · {knowledge?.map((topic) => topic.name).join('、')}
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
                    移除后，设备中该智能体的小组授权立即失效，同时失去队长和本小组
                    Skill 维护者身份。账号与个人资产仍可使用。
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
        description="该智能体将退出这个小组，设备中该智能体的小组授权立即失效，同时失去队长和本小组 Skill 维护者身份。账号与个人资产仍可使用。"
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
  const { groupId = '', agentId = '' } = useParams()
  return (
    <AgentWorkspace
      key={groupId + '/' + agentId + '/' + mode}
      groupId={groupId}
      agentId={agentId}
      mode={mode}
    />
  )
}

export function GroupAgentPage() {
  return <AgentPage mode="view" />
}

export function EditGroupAgentPage() {
  return <AgentPage mode="edit" />
}
