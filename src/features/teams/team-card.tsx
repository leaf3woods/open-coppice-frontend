import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { errorMessage } from '../../shared/api'
import { Alert, EmptyState } from '../../shared/ui/feedback'
import { Button } from '../../shared/ui/button'
import { Dialog } from '../../shared/ui/overlays'
import { useToast } from '../../shared/ui/toast-context'
import { RequestProblem } from '../session/session-problem'
import { TeamKnowledge } from './team-knowledge'
import { TeamForm } from './team-forms'
import { AgentRuntimeView, TeamRuntimeCard } from './team-runtime'
import {
  setTeamLeader,
  agentHref,
  teamHref,
  teamAgentQuery,
  teamsKeys,
  updateTeam,
  type TeamDetails,
} from './teams-api'

export function TeamWorkspaceCard({
  data,
  token,
  headingLevel = 1,
}: {
  data: TeamDetails
  token: string
  headingLevel?: 1 | 2
}) {
  const { notify } = useToast()
  const client = useQueryClient()
  const [membersOpen, setMembersOpen] = useState(true)
  const [activeAgentId, setActiveAgentId] = useState('')
  const [knowledgeOpen, setKnowledgeOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const teamId = data.id
  const [confirmLeader, setConfirmLeader] = useState(false)
  const agents = data.agents
  const leader = agents.find((agent) => agent.id === data.leaderAgentId)
  const activeAgent =
    agents.find((agent) => agent.id === activeAgentId) ?? leader ?? agents[0]

  const profileHref = activeAgent ? agentHref(teamId, activeAgent.id) : ''
  const initialAgent =
    data.activeAgent?.id === activeAgent?.id ? data.activeAgent : undefined
  const detail = useQuery({
    ...teamAgentQuery(teamId, activeAgent?.id ?? '', token),
    enabled: Boolean(activeAgent && !initialAgent),
  })
  const update = useMutation({
    mutationFn: (fields: {
      name: string
      description: string | null
      workspace: string | null
    }) => updateTeam(teamId, fields, token),
    onSuccess: async (saved) => {
      client.setQueryData<TeamDetails>(
        teamsKeys.detail(teamId),
        (current) =>
          current && {
            ...current,
            name: saved.name,
            description: saved.description ?? null,
            workspace: saved.workspace ?? null,
          },
      )
      setEditing(false)
      notify({ text: '团队资料已保存。' })
      await client.invalidateQueries({ queryKey: teamsKeys.lists() })
    },
  })
  const leaderUpdate = useMutation({
    mutationFn: (agentId: string | null) =>
      setTeamLeader(teamId, agentId, token),
    onSuccess: async () => {
      setConfirmLeader(false)
      notify({ text: '队长已更新。' })
      await Promise.all([
        client.invalidateQueries({ queryKey: teamsKeys.detail(teamId) }),
        client.invalidateQueries({ queryKey: teamsKeys.agents(teamId) }),
        client.invalidateQueries({ queryKey: teamsKeys.lists() }),
      ])
    },
  })

  return (
    <>
      {leaderUpdate.isError && !confirmLeader && (
        <Alert title="队长没有更新" className="oc-team-page__notice">
          {errorMessage(leaderUpdate.error)}
        </Alert>
      )}
      <TeamRuntimeCard
        team={data}
        newAgentHref={teamHref(teamId) + '/agents/new'}
        leader={leader}
        membersOpen={membersOpen}
        onToggleMembers={() => {
          setMembersOpen((open) => !open)
        }}
        activeAgentId={activeAgent?.id ?? ''}
        onSelectAgent={(agentId) => {
          setActiveAgentId(agentId)
        }}
        onKnowledge={() => {
          setKnowledgeOpen(true)
        }}
        onEditTeam={() => {
          update.reset()
          setEditing(true)
        }}
        headingLevel={headingLevel}
      >
        {activeAgent ? (
          <AgentRuntimeView
            profileHref={profileHref}
            accessHref={profileHref + '#access'}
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
          <EmptyState title="这个团队还没有智能体。">
            在成员抽屉末尾点击加号，创建第一位成员。
          </EmptyState>
        )}
      </TeamRuntimeCard>

      {knowledgeOpen && (
        <TeamKnowledge
          team={data}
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
          description={`${leader.name} 的现有凭证将立即失效，使用该凭证的服务将无法继续访问。`}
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
        onClose={() => {
          if (!update.isPending) setEditing(false)
        }}
        title="编辑团队"
        description="更新团队名称、描述和工作区。这些信息会出现在团队卡片里。"
        closeLabel="关闭编辑团队"
      >
        {editing && (
          <TeamForm
            team={data}
            pending={update.isPending}
            error={update.error}
            cancel={() => {
              setEditing(false)
            }}
            submit={(fields) => {
              update.mutate(fields)
            }}
          />
        )}
      </Dialog>
    </>
  )
}
