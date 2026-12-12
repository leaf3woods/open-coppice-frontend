import { PageHeading } from '../../shared/ui/page-heading'
import { EntryLink } from '../../shared/ui/entry-link'
import { Icon } from '../../shared/ui/icon'
import { Pagination } from '../../shared/ui/pagination'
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
      <PageHeading title="我的 Team" description="查看和管理你拥有的团队。">
        <Link className="button" to="/teams/new">
          <Icon name="plus" size={18} />
          创建 Team
        </Link>
      </PageHeading>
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
                  <EntryLink
                    icon="team"
                    title={team.name}
                    summary={team.description}
                    to={teamHref(team.id)}
                  />
                </li>
              ))}
            </ul>
          )}
          <Pagination
            page={page}
            pages={teams.data.totalPages}
            label="Team 列表分页"
            href={(value) => '?page=' + String(value)}
          />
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
      <PageHeading title="创建 Team" />
      <TeamForm
        cancel="/teams"
        submit={create.mutate}
        pending={create.isPending}
        error={create.error}
      />
    </section>
  )
}
