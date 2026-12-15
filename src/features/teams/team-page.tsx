import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router'
import { useDocumentTitle } from '../../shared/use-document-title'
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
    <section className="oc-team-page">
      <BackLink to="/teams">返回我的团队</BackLink>
      <TeamWorkspaceCard teamId={teamId} token={token} headingLevel={1} />
    </section>
  )
}
