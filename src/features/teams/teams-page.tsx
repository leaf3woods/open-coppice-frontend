import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { RequestProblem } from '../library/request-problem'
import { useSession } from '../session/session-context'
import { TeamForm } from './team-forms'
import {
  createTeam,
  teamHref,
  teamListQuery,
  teamsKeys,
  type TeamFields,
} from './teams-api'

export function TeamsPage() {
  const { session } = useSession()
  const [params] = useSearchParams()
  const requested = Number(params.get('page'))
  const page =
    Number.isSafeInteger(requested) && requested > 0 && requested <= 21_474_837
      ? requested
      : 1
  const teams = useQuery(teamListQuery(page, session?.token ?? ''))
  return (
    <section className="workspace-page team-workspace">
      <div className="page-heading">
        <div>
          <h1>我的 Team</h1>
          <p>查看和管理你拥有的团队。</p>
        </div>
        <Link className="button" to="/teams/new">
          创建 Team
        </Link>
      </div>
      {teams.isPending ? (
        <p className="feedback" role="status">
          正在加载 Team…
        </p>
      ) : teams.isError ? (
        <RequestProblem
          error={teams.error}
          retry={() => void teams.refetch()}
        />
      ) : (
        <>
          <p className="result-count" role="status">
            共 {teams.data.totalItems} 个 Team
          </p>
          {teams.data.content.length === 0 ? (
            <p className="feedback">
              {page > 1
                ? '此页没有 Team。'
                : '创建第一个 Team 后，就可以添加 Agent 并设置队长。'}
            </p>
          ) : (
            <ul className="entries">
              {teams.data.content.map((team) => (
                <li key={team.id}>
                  <Link className="entry-link" to={teamHref(team.id)}>
                    <div>
                      <h2>{team.name}</h2>
                      {team.description && (
                        <p className="summary">{team.description}</p>
                      )}
                    </div>
                    <span className="arrow" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {(page > 1 || teams.data.totalPages > 1) && (
            <nav className="pagination" aria-label="Team 列表分页">
              {page > 1 && (
                <Link className="text-link" to={'?page=' + String(page - 1)}>
                  上一页
                </Link>
              )}
              <span>
                第 {page} 页 / 共 {teams.data.totalPages} 页
              </span>
              {page < teams.data.totalPages && (
                <Link className="text-link" to={'?page=' + String(page + 1)}>
                  下一页
                </Link>
              )}
            </nav>
          )}
        </>
      )}
    </section>
  )
}

export function NewTeamPage() {
  const { session } = useSession()
  const navigate = useNavigate()
  const client = useQueryClient()
  const create = useMutation({
    mutationFn: (data: TeamFields) => createTeam(data, session?.token ?? ''),
    onSuccess: (team) => {
      void client.invalidateQueries({ queryKey: teamsKeys.lists })
      void navigate(teamHref(team.id), { replace: true })
    },
  })
  return (
    <section className="workspace-page team-workspace">
      <Link to="/teams" className="back-link">
        返回我的 Team
      </Link>
      <div className="page-heading team-form-heading">
        <h1>创建 Team</h1>
      </div>
      <TeamForm
        cancel="/teams"
        submit={create.mutate}
        pending={create.isPending}
        error={create.error}
      />
    </section>
  )
}
