import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useDocumentTitle } from '../../shared/use-document-title'
import { buttonClassName } from '../../shared/ui/button-class'
import { EmptyState } from '../../shared/ui/feedback'
import { Icon } from '../../shared/ui/icon'
import { BackLink, Pagination } from '../../shared/ui/navigation'
import { useSession } from '../session/session-context'
import { RequestProblem } from '../session/session-problem'
import { TeamWorkspaceCard } from './team-card'
import { TeamForm } from './team-forms'
import {
  createTeam,
  teamHref,
  teamListQuery,
  teamsKeys,
  type TeamFields,
} from './teams-api'
import './teams.css'

function safePage(value: string | null) {
  const page = Number(value)
  return Number.isSafeInteger(page) && page > 0 && page <= 21_474_837 ? page : 1
}

function TeamCardSkeleton() {
  return (
    <div className="oc-team-card oc-team-card--skeleton" aria-hidden="true">
      <span className="oc-skeleton__line oc-skeleton__line--short" />
      <span className="oc-skeleton__line oc-skeleton__line--long" />
      <span className="oc-skeleton__line oc-skeleton__line--medium" />
      <span className="oc-skeleton__line oc-skeleton__line--short" />
    </div>
  )
}

export function TeamsPage() {
  useDocumentTitle('我的团队')
  const { session } = useSession()
  const token = session?.token ?? ''
  const [params] = useSearchParams()
  const page = safePage(params.get('page'))
  const teams = useQuery(teamListQuery(page, token))

  function pageHref(value: number) {
    const next = new URLSearchParams(params)
    if (value === 1) next.delete('page')
    else next.set('page', String(value))
    return '?' + next.toString()
  }

  return (
    <section className="oc-page-frame oc-team-page">
      <header className="oc-team-page__head">
        <div>
          <h1>我的团队</h1>
          <p>查看团队工作区，管理智能体、队长和访问权限。</p>
        </div>
        <div className="oc-team-page__actions">
          <Link className={buttonClassName('secondary')} to="/teams/assistant">
            <Icon name="user" size={17} />
            <span className="oc-btn__label">个人助理</span>
          </Link>
          <Link className={buttonClassName()} to="/teams/new">
            <Icon name="plus" size={17} />
            <span className="oc-btn__label">创建团队</span>
          </Link>
        </div>
      </header>

      {teams.isPending ? (
        <div className="oc-team-grid" role="status" aria-live="polite">
          <span className="oc-sr">正在加载团队…</span>
          <TeamCardSkeleton />
          <TeamCardSkeleton />
        </div>
      ) : teams.isError ? (
        <RequestProblem
          error={teams.error}
          retry={() => void teams.refetch()}
          title="团队没有读到"
        />
      ) : (
        <>
          {teams.data.content.length === 0 ? (
            <EmptyState
              title="还没有团队。"
              action={
                page > 1 ? (
                  <Link className={buttonClassName('quiet')} to={pageHref(1)}>
                    <span className="oc-btn__label">回到第一页</span>
                  </Link>
                ) : (
                  <Link className={buttonClassName('quiet')} to="/teams/new">
                    <span className="oc-btn__label">创建第一个团队</span>
                  </Link>
                )
              }
            >
              {page > 1
                ? '这一页没有团队，可能已被移除。'
                : '创建第一个团队后，就可以添加智能体并指定队长。'}
            </EmptyState>
          ) : (
            <ul className="oc-team-grid">
              {teams.data.content.map((team) => (
                <li key={team.id}>
                  <TeamWorkspaceCard
                    data={team}
                    token={token}
                    headingLevel={2}
                  />
                </li>
              ))}
            </ul>
          )}
          <footer className="oc-teams__footer">
            <p className="oc-result-count" role="status">
              共 {teams.data.totalItems} 个团队
            </p>
            {teams.data.content.length > 0 && (
              <Pagination
                page={page}
                pages={teams.data.totalPages}
                label="团队列表分页"
                href={pageHref}
              />
            )}
          </footer>
        </>
      )}
    </section>
  )
}

export function NewTeamPage() {
  useDocumentTitle('创建团队')
  const { session } = useSession()
  const navigate = useNavigate()
  const client = useQueryClient()
  const create = useMutation({
    mutationFn: (fields: TeamFields) =>
      createTeam(fields, session?.token ?? ''),
    onSuccess: (team) => {
      void client.invalidateQueries({ queryKey: teamsKeys.lists() })
      void navigate(teamHref(team.id), { replace: true })
    },
  })

  return (
    <section className="oc-page-frame oc-team-page">
      <header className="oc-team-page__head">
        <div>
          <BackLink to="/teams">返回我的团队</BackLink>
          <h1>创建团队</h1>
          <p>
            先写下团队的名字和职责。创建后可以直接在团队卡片里添加智能体、指定队长并按需要签发访问凭证。
          </p>
        </div>
      </header>
      <section className="oc-panel oc-team-form-card">
        <TeamForm
          cancel="/teams"
          pending={create.isPending}
          error={create.error}
          submit={(fields) => {
            create.mutate(fields)
          }}
        />
      </section>
    </section>
  )
}
