import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { errorMessage } from '../../shared/api'
import { Alert, EmptyState, SkeletonRows } from '../../shared/ui/feedback'
import { Dialog } from '../../shared/ui/overlays'
import { useToast } from '../../shared/ui/toast-context'
import { RequestProblem } from '../session/session-problem'
import { TeamForm } from './team-forms'
import { AgentRuntimeView, TeamRuntimeCard } from './team-runtime'
import {
  setTeamLeader,
  teamAgentQuery,
  teamDetailsQuery,
  teamsKeys,
  updateTeam,
  type TeamDetails,
} from './teams-api'

export function TeamWorkspaceCard({
  teamId,
  token,
  headingLevel = 1,
}: {
  teamId: string
  token: string
  headingLevel?: 1 | 2
}) {
  const { notify } = useToast()
  const client = useQueryClient()
  const [membersOpen, setMembersOpen] = useState(true)
  const [activeAgentId, setActiveAgentId] = useState('')
  const [editing, setEditing] = useState(false)
  const team = useQuery(teamDetailsQuery(teamId, token))
  const agents = team.data?.agents ?? []
  const leader = agents.find((agent) => agent.id === team.data?.leaderAgentId)
  const activeAgent =
    agents.find((agent) => agent.id === activeAgentId) ?? leader ?? agents[0]

  const detail = useQuery({
    ...teamAgentQuery(teamId, activeAgent?.id ?? '', token),
    enabled: Boolean(activeAgent),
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
      await client.invalidateQueries({ queryKey: teamsKeys.lists })
    },
  })
  const leaderUpdate = useMutation({
    mutationFn: (agentId: string | null) =>
      setTeamLeader(teamId, agentId, token),
    onSuccess: async () => {
      notify({ text: '队长已更新。' })
      await client.invalidateQueries({
        queryKey: teamsKeys.detail(teamId),
      })
      await client.invalidateQueries({
        queryKey: ['workspace', 'teams', 'agent', teamId],
      })
      await client.invalidateQueries({ queryKey: teamsKeys.lists })
    },
  })

  if (team.isPending) {
    return (
      <div className="oc-team-card oc-team-card--loading">
        <SkeletonRows label="正在加载团队…" rows={4} />
      </div>
    )
  }

  if (team.isError) {
    return (
      <div className="oc-team-card oc-team-card--loading">
        <RequestProblem
          error={team.error}
          retry={() => void team.refetch()}
          title="团队没有读到"
        />
      </div>
    )
  }

  const data = team.data

  return (
    <>
      {leaderUpdate.isError && (
        <Alert title="队长没有更新" className="oc-team-page__notice">
          {errorMessage(leaderUpdate.error)}
        </Alert>
      )}
      <TeamRuntimeCard
        team={data}
        leader={leader}
        membersOpen={membersOpen}
        onToggleMembers={() => {
          setMembersOpen((open) => !open)
        }}
        activeAgentId={activeAgent?.id ?? ''}
        onSelectAgent={(agentId) => {
          setActiveAgentId(agentId)
        }}
        onEditTeam={() => {
          update.reset()
          setEditing(true)
        }}
        headingLevel={headingLevel}
      >
        {activeAgent ? (
          <AgentRuntimeView
            teamId={teamId}
            agent={activeAgent}
            isLeader={activeAgent.id === data.leaderAgentId}
            detail={detail.data}
            detailPending={detail.isPending}
            detailError={detail.isError}
            onRetryDetail={() => {
              void detail.refetch()
            }}
            onToggleLeader={() => {
              leaderUpdate.mutate(
                activeAgent.id === data.leaderAgentId ? null : activeAgent.id,
              )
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
