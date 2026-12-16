import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router'
import { useDocumentTitle } from '../../shared/use-document-title'
import { SkeletonRows } from '../../shared/ui/feedback'
import { RequestProblem } from '../session/session-problem'
import { BackLink } from '../../shared/ui/navigation'
import { useSession } from '../session/session-context'
import { TeamWorkspaceCard } from './team-card'
import { teamDetailsQuery } from './teams-api'
import './teams.css'

export function TeamPage() {
  const { teamId = '' } = useParams()
  const { session } = useSession()
  const token = session?.token ?? ''
  const team = useQuery(teamDetailsQuery(teamId, token))
  useDocumentTitle(team.data?.name ?? '团队')

  return (
    <section className="oc-page-frame oc-team-page">
      <BackLink to="/teams">返回我的团队</BackLink>
      {team.isPending ? (
        <SkeletonRows label="正在加载团队…" />
      ) : team.isError ? (
        <RequestProblem
          error={team.error}
          retry={() => void team.refetch()}
          title="团队没有读到"
        />
      ) : (
        <TeamWorkspaceCard key={teamId} data={team.data} token={token} />
      )}
    </section>
  )
}
