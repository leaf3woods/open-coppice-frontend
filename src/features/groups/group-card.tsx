import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { SelectField } from '../../shared/ui/select-field'
import { useNavigate, useLocation, useSearchParams } from 'react-router'
import { errorMessage } from '../../shared/api'
import { Alert, EmptyState } from '../../shared/ui/feedback'
import { Button } from '../../shared/ui/button'
import { Dialog } from '../../shared/ui/overlays'
import { useToast } from '../../shared/ui/toast-context'
import { RequestProblem } from '../session/session-problem'
import { GroupKnowledge } from './group-knowledge'
import { AgentForm, GroupForm } from './group-forms'
import { RadioGroup } from '../../shared/ui/fields'
import { AgentRuntimeView, GroupRuntimeCard } from './group-runtime'
import { groupCardId, groupListPage, type AgentEntry } from './group-navigation'
import {
  addMember,
  createGroupAgent,
  type AgentProfile,
  disbandGroup,
  ownedAgentsQuery,
  setGroupLeader,
  agentHref,
  groupHref,
  groupAgentQuery,
  groupsKeys,
  updateGroup,
  type GroupDetails,
  type GroupFields,
} from './groups-api'

export function GroupWorkspaceCard({
  data,
  token,
  headingLevel = 1,
}: {
  data: GroupDetails
  token: string
  headingLevel?: 1 | 2
}) {
  const { notify } = useToast()
  const client = useQueryClient()
  const [params, setParams] = useSearchParams()
  const { hash } = useLocation()
  const [membersOverride, setMembersOverride] = useState<boolean>()
  const [knowledgeOpen, setKnowledgeOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const groupId = data.id
  const inList = headingLevel === 2
  const cardId = groupCardId(groupId)
  const [confirmLeader, setConfirmLeader] = useState(false)
  const navigate = useNavigate()
  const [manage, setManage] = useState(false)
  const [confirmDisband, setConfirmDisband] = useState(false)
  const [selected, setSelected] = useState('')
  const [mode, setMode] = useState('join')
  function showMember(memberId: string) {
    setMembersOverride(true)
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (inList) next.set('group', groupId)
        next.set('agent', memberId)
        return next
      },
      { replace: true, preventScrollReset: true },
    )
  }
  const create = useMutation({
    mutationFn: (profile: AgentProfile) =>
      createGroupAgent(groupId, profile, token),
    onSuccess: async (agent) => {
      setManage(false)
      client.setQueryData(groupsKeys.agent(groupId, agent.id), agent)
      showMember(agent.id)
      notify({ text: '已创建智能体并加入本组。' })
      await client.invalidateQueries({ queryKey: groupsKeys.all })
    },
  })
  const owned = useQuery({
    ...ownedAgentsQuery(token),
    enabled: manage && mode === 'join',
  })
  const join = useMutation({
    mutationFn: (id: string) => addMember(groupId, id, token),
    onSuccess: async (_, agentId) => {
      setManage(false)
      showMember(agentId)
      notify({ text: '成员已加入小组。' })
      await client.invalidateQueries({ queryKey: groupsKeys.all })
    },
  })
  const disband = useMutation({
    mutationFn: () => disbandGroup(groupId, token),
    onSuccess: async () => {
      setManage(false)
      setConfirmDisband(false)
      if (!inList) await navigate('/groups', { replace: true })
      await client.invalidateQueries({ queryKey: groupsKeys.lists() })
      notify({ text: '小组已解散，智能体已保留。' })
    },
  })
  const agents = data.agents
  const candidates = (owned.data ?? []).filter(
    (a) => a.isEnabled && !agents.some((m) => m.id === a.id),
  )
  const leader = agents.find((agent) => agent.id === data.leaderAgentId)
  const selectedId =
    !inList || params.get('group') === groupId ? params.get('agent') : null
  const activeAgent =
    agents.find((agent) => agent.id === selectedId) ?? leader ?? agents[0]
  const membersOpen =
    membersOverride ?? (!inList || !agents.length || Boolean(selectedId))
  const entry: AgentEntry = {
    fromCard: true,
    ...(inList ? { listPage: groupListPage(params.get('page')) } : {}),
  }

  const profileHref = activeAgent ? agentHref(groupId, activeAgent.id) : ''
  const initialAgent =
    data.activeAgent?.id === activeAgent?.id ? data.activeAgent : undefined
  const detail = useQuery({
    ...groupAgentQuery(groupId, activeAgent?.id ?? '', token),
    enabled: Boolean(activeAgent && !initialAgent),
  })

  useEffect(() => {
    if (inList && hash === '#' + cardId) {
      document.getElementById(cardId)?.scrollIntoView({ block: 'start' })
    }
  }, [inList, cardId, hash])
  const update = useMutation({
    mutationFn: (fields: GroupFields) => updateGroup(groupId, fields, token),
    onSuccess: async (saved) => {
      client.setQueryData<GroupDetails>(
        groupsKeys.detail(groupId),
        (current) =>
          current && {
            ...current,
            name: saved.name,
            description: saved.description ?? null,
            instructions: saved.instructions ?? null,
            workspace: saved.workspace ?? null,
            projectRepositories: saved.projectRepositories ?? [],
          },
      )
      setEditing(false)
      notify({ text: '小组资料已保存。' })
      await client.invalidateQueries({ queryKey: groupsKeys.lists() })
    },
  })
  const leaderUpdate = useMutation({
    mutationFn: (agentId: string | null) =>
      setGroupLeader(groupId, agentId, token),
    onSuccess: async () => {
      setConfirmLeader(false)
      notify({ text: '队长已更新。' })
      await Promise.all([
        client.invalidateQueries({ queryKey: groupsKeys.detail(groupId) }),
        client.invalidateQueries({ queryKey: groupsKeys.agents(groupId) }),
        client.invalidateQueries({ queryKey: groupsKeys.lists() }),
      ])
    },
  })

  return (
    <>
      {leaderUpdate.isError && !confirmLeader && (
        <Alert title="队长没有更新" className="oc-group-page__notice">
          {errorMessage(leaderUpdate.error)}
        </Alert>
      )}
      <GroupRuntimeCard
        group={data}
        cardId={cardId}
        detailHref={inList ? groupHref(groupId) : undefined}
        onAddMember={() => {
          setMode('join')
          setSelected('')
          join.reset()
          create.reset()
          setManage(true)
        }}
        leader={leader}
        membersOpen={membersOpen}
        onToggleMembers={() => {
          setMembersOverride(!membersOpen)
        }}
        activeAgentId={activeAgent?.id ?? ''}
        onSelectAgent={showMember}
        onKnowledge={() => {
          setKnowledgeOpen(true)
        }}
        onEditGroup={() => {
          update.reset()
          setEditing(true)
        }}
        headingLevel={headingLevel}
      >
        {activeAgent ? (
          <AgentRuntimeView
            profileHref={profileHref}
            entry={entry}
            agent={activeAgent}
            isLeader={activeAgent.id === data.leaderAgentId}
            detail={initialAgent ?? detail.data}
            detailPending={!initialAgent && detail.isPending}
            detailError={!initialAgent && detail.isError}
            onRetryDetail={() => {
              void detail.refetch()
            }}
            onToggleLeader={() => {
              leaderUpdate.reset()
              if (leader) setConfirmLeader(true)
              else leaderUpdate.mutate(activeAgent.id)
            }}
            leaderPending={leaderUpdate.isPending}
            leaderDisabled={!activeAgent.isEnabled}
          />
        ) : (
          <EmptyState title="这个小组还没有智能体。">
            点成员区的「＋」，可以加入已有智能体，也可以新建。
          </EmptyState>
        )}
      </GroupRuntimeCard>
      <Dialog
        open={manage}
        size="form"
        title="添加成员"
        description={'为「' + data.name + '」添加一位成员。'}
        onClose={() => {
          if (!join.isPending && !create.isPending) setManage(false)
        }}
      >
        {manage && (
          <div className="oc-member-choice">
            <RadioGroup
              name={cardId + '-mode'}
              legend="添加方式"
              value={mode}
              options={[
                {
                  value: 'join',
                  label: '加入已有智能体',
                  disabled: create.isPending,
                },
                {
                  value: 'create',
                  label: '新建并加入',
                  disabled: join.isPending,
                },
              ]}
              onChange={setMode}
            />
            {mode === 'create' ? (
              <AgentForm
                idPrefix={cardId + '-new'}
                pending={create.isPending}
                error={create.error}
                submit={(body) => {
                  create.mutate(body)
                }}
                cancel={() => {
                  setManage(false)
                }}
              />
            ) : (
              <>
                {owned.isError ? (
                  <RequestProblem
                    error={owned.error}
                    retry={() => void owned.refetch()}
                    title="无法加载智能体"
                  />
                ) : owned.isPending ? (
                  <p role="status">正在读取你名下的智能体…</p>
                ) : !candidates.length ? (
                  <EmptyState title="没有可加入的智能体。">
                    可切换到「新建并加入」，或先在智能体目录创建一个。
                  </EmptyState>
                ) : (
                  <SelectField
                    id={cardId + '-join'}
                    label="添加已有智能体"
                    value={selected}
                    onChange={setSelected}
                    options={[
                      { value: '', label: '选择智能体' },
                      ...candidates.map((a) => ({
                        value: a.id,
                        label: a.name,
                      })),
                    ]}
                  />
                )}
                {join.isError && (
                  <RequestProblem error={join.error} title="无法添加成员" />
                )}
                {!!candidates.length && (
                  <div className="oc-form-actions">
                    <Button
                      disabled={!selected}
                      loading={join.isPending}
                      onClick={() => {
                        join.mutate(selected)
                      }}
                    >
                      加入小组
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </Dialog>
      <Dialog
        open={confirmDisband}
        title={'解散「' + data.name + '」？'}
        description="小组授权立即失效；智能体、历史和公共知识会保留。此操作无法撤销。"
        onClose={() => {
          if (!disband.isPending) setConfirmDisband(false)
        }}
        actions={
          <>
            <Button
              variant="quiet"
              disabled={disband.isPending}
              onClick={() => {
                setConfirmDisband(false)
              }}
            >
              取消
            </Button>
            <Button
              variant="danger"
              loading={disband.isPending}
              onClick={() => {
                disband.mutate()
              }}
            >
              确认解散
            </Button>
          </>
        }
      >
        {disband.isError && (
          <RequestProblem error={disband.error} title="无法解散小组" />
        )}
      </Dialog>
      {knowledgeOpen && (
        <GroupKnowledge
          group={data}
          token={token}
          close={() => {
            setKnowledgeOpen(false)
          }}
        />
      )}
      {leader && activeAgent && (
        <Dialog
          open={confirmLeader}
          onClose={() => {
            if (!leaderUpdate.isPending) setConfirmLeader(false)
          }}
          title={leader.id === activeAgent.id ? '卸任队长？' : '更换队长？'}
          description={`${leader.name} 将不再担任队长，现有设备授权不受队长变更影响。`}
          actions={
            <>
              <Button
                variant="quiet"
                disabled={leaderUpdate.isPending}
                onClick={() => {
                  setConfirmLeader(false)
                }}
              >
                取消
              </Button>
              <Button
                variant="danger"
                loading={leaderUpdate.isPending}
                onClick={() => {
                  leaderUpdate.mutate(
                    leader.id === activeAgent.id ? null : activeAgent.id,
                  )
                }}
              >
                {leader.id === activeAgent.id
                  ? '确认卸任'
                  : '确认任命 ' + activeAgent.name}
              </Button>
            </>
          }
        >
          {leaderUpdate.isError && (
            <RequestProblem error={leaderUpdate.error} title="队长没有更新" />
          )}
        </Dialog>
      )}
      <Dialog
        open={editing}
        size="form"
        onClose={() => {
          if (!update.isPending) setEditing(false)
        }}
        title="编辑小组"
        description="小组描述用于选择小组，工作要求会加入成员的会话。"
        closeLabel="关闭编辑小组"
      >
        {editing && (
          <>
            <GroupForm
              group={data}
              pending={update.isPending}
              error={update.error}
              cancel={() => {
                setEditing(false)
              }}
              submit={(fields) => {
                update.mutate(fields)
              }}
            />
            <div className="oc-group-danger">
              <p>解散后，组内智能体仍归各自的拥有者。</p>
              <Button
                variant="danger"
                disabled={update.isPending}
                onClick={() => {
                  disband.reset()
                  setEditing(false)
                  setConfirmDisband(true)
                }}
              >
                解散小组
              </Button>
            </div>
          </>
        )}
      </Dialog>
    </>
  )
}
