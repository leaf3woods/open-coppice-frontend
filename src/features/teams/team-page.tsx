import { PageHeading } from '../../shared/ui/page-heading'
import { Icon } from '../../shared/ui/icon'
import { Button } from '../../shared/ui/button'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useLocation, useParams } from 'react-router'
import { RequestProblem } from '../library/request-problem'
import { useSession } from '../session/session-context'
import { TeamForm } from './team-forms'
import {
  agentHref,
  setTeamLeader,
  teamDetailsQuery,
  teamHref,
  teamsKeys,
  updateTeam,
  type AgentSummary,
  type TeamDetails,
  type TeamFields,
} from './teams-api'

function LeaderForm({
  teamId,
  token,
  agents,
  leaderId,
}: {
  teamId: string
  token: string
  agents: AgentSummary[]
  leaderId: string | null
}) {
  const [choice, setChoice] = useState(leaderId ?? '')
  const client = useQueryClient()
  const update = useMutation({
    mutationFn: (id: string | null) => setTeamLeader(teamId, id, token),
    onSuccess: async (saved) => {
      client.setQueryData<TeamDetails>(
        teamsKeys.detail(teamId),
        (current) =>
          current && { ...current, leaderAgentId: saved.leaderAgentId ?? null },
      )
      await client.invalidateQueries({ queryKey: teamsKeys.lists })
    },
  })
  const eligible = agents.filter((agent) => agent.isEnabled)
  const currentLeader = agents.find((agent) => agent.id === leaderId)
  const retiredLeader = currentLeader && !currentLeader.isEnabled

  return (
    <form
      className="stack-form leader-form"
      onSubmit={(event) => {
        event.preventDefault()
        if (!update.isPending && choice !== (leaderId ?? ''))
          update.mutate(choice || null)
      }}
    >
      <label>
        当前队长
        <select
          value={choice}
          onChange={(event) => {
            setChoice(event.target.value)
          }}
          disabled={update.isPending}
        >
          <option value="">无队长</option>
          {retiredLeader && (
            <option value={currentLeader.id} disabled>
              {currentLeader.name}（已停用）
            </option>
          )}
          {eligible.map((agent) => (
            <option key={agent.id} value={agent.id}>
              {agent.name}
            </option>
          ))}
        </select>
      </label>
      {eligible.length === 0 && !leaderId && (
        <p className="text-sm text-muted">创建智能体后即可设置队长。</p>
      )}
      {update.error && <RequestProblem error={update.error} />}
      <Button
        variant="outline"
        type="submit"
        disabled={choice === (leaderId ?? '') || update.isPending}
      >
        {update.isPending ? '保存中…' : '保存队长'}
      </Button>
    </form>
  )
}

function TeamWorkspace({ id }: { id: string }) {
  const { session } = useSession()
  const token = session?.token ?? ''
  const [editing, setEditing] = useState(false)
  const client = useQueryClient()
  const state: unknown = useLocation().state
  const team = useQuery(teamDetailsQuery(id, token))
  const update = useMutation({
    mutationFn: (data: TeamFields) => updateTeam(id, data, token),
    onSuccess: async (saved) => {
      client.setQueryData<TeamDetails>(
        teamsKeys.detail(id),
        (current) =>
          current && {
            ...current,
            name: saved.name,
            description: saved.description ?? null,
            workspace: saved.workspace ?? null,
          },
      )
      setEditing(false)
      await client.invalidateQueries({ queryKey: teamsKeys.lists })
    },
  })
  const leader = team.data?.agents.find(
    (agent) => agent.id === team.data.leaderAgentId,
  )

  return (
    <section className="workspace-page team-workspace">
      <Link to="/teams" className="back-link">
        返回我的团队
      </Link>
      {team.isPending ? (
        <p className="feedback" role="status">
          正在加载团队…
        </p>
      ) : team.isError ? (
        <RequestProblem error={team.error} retry={() => void team.refetch()} />
      ) : (
        <>
          <PageHeading
            title={team.data.name}
            description={team.data.description ?? null}
          >
            <div className="team-actions">
              {!editing && (
                <Button
                  variant="outline"
                  onClick={() => {
                    update.reset()
                    setEditing(true)
                  }}
                >
                  编辑团队
                </Button>
              )}
              <Link to={teamHref(id) + '/agents/new'} className="button">
                <Icon name="plus" size={18} />
                创建智能体
              </Link>
            </div>
          </PageHeading>
          {!editing && (
            <div className="team-summary">
              {team.data.workspace && (
                <p className="team-summary__workspace">
                  工作区 {team.data.workspace}
                </p>
              )}
              <dl className="team-facts">
                <div>
                  <dt>成员</dt>
                  <dd>{team.data.agents.length} 位智能体</dd>
                </div>
                <div>
                  <dt>队长</dt>
                  <dd>{leader?.name ?? '未指定'}</dd>
                </div>
              </dl>
            </div>
          )}
          {editing && (
            <section className="team-panel mb-9">
              <h2>编辑团队</h2>{' '}
              <TeamForm
                team={team.data}
                pending={update.isPending}
                error={update.error}
                submit={update.mutate}
                cancel={() => {
                  setEditing(false)
                  update.reset()
                }}
              />
            </section>
          )}
          {state === 'member-removed' && (
            <p className="team-notice" role="status">
              成员已移除。
            </p>
          )}
          <div className="team-columns">
            <section className="team-panel" aria-labelledby="team-agents-title">
              <div className="team-section-heading">
                <h2 id="team-agents-title">团队成员</h2>
                <span>{team.data.agents.length} 位智能体</span>
              </div>
              {team.data.agents.length === 0 ? (
                <p className="feedback">这个团队还没有智能体。</p>
              ) : (
                <ul className="entries">
                  {team.data.agents.map((agent) => (
                    <li key={agent.id}>
                      <Link
                        className="team-member-link"
                        to={agentHref(id, agent.id)}
                      >
                        <span className="member-avatar" aria-hidden="true">
                          {Array.from(agent.name)[0]}
                        </span>
                        <div className="member-details">
                          <span className="member-name">{agent.name}</span>{' '}
                          {agent.id === team.data.leaderAgentId && (
                            <span className="member-role">队长</span>
                          )}{' '}
                          {!agent.isEnabled && (
                            <span className="member-state">已停用</span>
                          )}
                          {agent.description && (
                            <p className="summary">{agent.description}</p>
                          )}
                        </div>
                        <Icon name="arrow" size={17} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <aside className="team-settings">
              <section className="team-panel" aria-labelledby="team-lead-title">
                <h2 id="team-lead-title">队长设置</h2>
                <LeaderForm
                  key={team.data.leaderAgentId ?? ''}
                  teamId={id}
                  token={token}
                  agents={team.data.agents}
                  leaderId={team.data.leaderAgentId ?? null}
                />
              </section>
            </aside>
          </div>
        </>
      )}
    </section>
  )
}

export function TeamPage() {
  const { teamId = '' } = useParams()
  return <TeamWorkspace key={teamId} id={teamId} />
}
