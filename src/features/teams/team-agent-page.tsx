import { PageHeading } from '../../shared/ui/page-heading'
import { AgentAccess } from './agent-access'
import { Button } from '../../shared/ui/button'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router'
import { RequestProblem } from '../library/request-problem'
import { useSession } from '../session/session-context'
import {
  AgentCredentialsForm,
  AgentProfileForm,
  AgentProfileValues,
} from './team-forms'
import {
  agentHref,
  issueAgentKey,
  revokeAgentKey,
  createTeamAgent,
  removeTeamAgent,
  teamAgentQuery,
  teamDetailsQuery,
  teamHref,
  teamsKeys,
  updateTeamAgent,
  type AgentCredentials,
  type AgentProfile,
  type TeamDetails,
} from './teams-api'

export function NewTeamAgentPage() {
  const { teamId = '' } = useParams()
  const { session } = useSession()
  const token = session?.token ?? ''
  const client = useQueryClient()
  const navigate = useNavigate()
  const link = teamHref(teamId)
  const team = useQuery(teamDetailsQuery(teamId, token))
  const create = useMutation({
    gcTime: 0,
    mutationFn: (body: AgentCredentials) =>
      createTeamAgent(teamId, body, token),
    onSuccess: (agent) => {
      client.setQueryData(teamsKeys.agent(teamId, agent.id), agent)
      void client.invalidateQueries({ queryKey: teamsKeys.detail(teamId) })
      void navigate(agentHref(teamId, agent.id), { replace: true })
    },
  })

  return (
    <section className="workspace-page team-workspace">
      <Link className="back-link" to={link}>
        返回 Team
      </Link>
      <PageHeading title="创建 Agent" description={team.data?.name ?? null} />
      {team.isPending ? (
        <p className="feedback" role="status">
          正在加载 Team…
        </p>
      ) : team.isError ? (
        <RequestProblem error={team.error} retry={() => void team.refetch()} />
      ) : (
        <AgentCredentialsForm
          back={link}
          pending={create.isPending}
          error={create.error}
          submit={create.mutate}
        />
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
  const client = useQueryClient()
  const navigate = useNavigate()
  const [mode, setMode] = useState<'view' | 'edit' | 'remove'>('view')
  const agent = useQuery(teamAgentQuery(teamId, agentId, token))
  const update = useMutation({
    mutationFn: (profile: AgentProfile) =>
      updateTeamAgent(teamId, agentId, profile, token),
    onSuccess: (updated) => {
      client.setQueryData(teamsKeys.agent(teamId, agentId), updated)
      void client.invalidateQueries({ queryKey: teamsKeys.detail(teamId) })
      setMode('view')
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
      void client.invalidateQueries({ queryKey: teamsKeys.detail(teamId) })
      void client.invalidateQueries({ queryKey: teamsKeys.lists })
      await navigate(teamHref(teamId), {
        replace: true,
        flushSync: true,
        state: 'member-removed',
      })
      client.removeQueries({
        queryKey: teamsKeys.agent(teamId, agentId),
        exact: true,
      })
    },
  })

  return (
    <section className="workspace-page team-workspace">
      <Link className="back-link" to={teamHref(teamId)}>
        返回 Team
      </Link>
      {agent.isPending ? (
        <p className="feedback" role="status">
          正在加载 Agent…
        </p>
      ) : agent.isError ? (
        <RequestProblem
          error={agent.error}
          retry={() => void agent.refetch()}
        />
      ) : (
        <>
          <PageHeading
            title={agent.data.name}
            description={agent.data.description ?? null}
          >
            {mode === 'view' && (
              <Button
                onClick={() => {
                  update.reset()
                  setMode('edit')
                }}
              >
                编辑 Agent
              </Button>
            )}
          </PageHeading>
          {mode === 'edit' ? (
            <AgentProfileForm
              agent={agent.data}
              pending={update.isPending}
              error={update.error}
              submit={update.mutate}
              cancel={() => {
                setMode('view')
              }}
            />
          ) : (
            <div className="agent-layout">
              <section>
                <h2 className="profile-heading">资料与偏好</h2>
                <AgentProfileValues agent={agent.data} />
              </section>
              {mode === 'view' && (
                <AgentAccess
                  name={agent.data.name}
                  key={agentId + String(agent.data.isTeamLeader)}
                  leader={agent.data.isTeamLeader === true}
                  enabled={agent.data.isEnabled}
                  issue={(settings) =>
                    issueAgentKey(teamId, agentId, settings, token)
                  }
                  revoke={() => revokeAgentKey(teamId, agentId, token)}
                />
              )}
              <section className="team-removal">
                {mode === 'remove' ? (
                  <>
                    <h2>移除 {agent.data.name}？</h2>
                    <p>
                      该 Agent 将退出此
                      Team，已签发的凭证将失效，同时失去队长和本 Team 的 Skill
                      维护者身份。账号与个人资产仍可使用。
                    </p>
                    {remove.error && <RequestProblem error={remove.error} />}
                    <div className="team-actions">
                      <Button
                        variant="danger"
                        disabled={remove.isPending}
                        onClick={() => {
                          remove.mutate()
                        }}
                      >
                        {remove.isPending ? '移除中…' : '确认移除'}
                      </Button>
                      <Button
                        variant="quiet"
                        disabled={remove.isPending}
                        onClick={() => {
                          setMode('view')
                        }}
                      >
                        取消
                      </Button>
                    </div>
                  </>
                ) : (
                  <Button
                    variant="outline"
                    className="remove-outline"
                    onClick={() => {
                      remove.reset()
                      setMode('remove')
                    }}
                  >
                    移除成员
                  </Button>
                )}
              </section>
            </div>
          )}
        </>
      )}
    </section>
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
