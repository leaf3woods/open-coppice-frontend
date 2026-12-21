import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router'
import { useDocumentTitle } from '../../shared/use-document-title'
import { SkeletonRows } from '../../shared/ui/feedback'
import { RequestProblem } from '../session/session-problem'
import { BackLink } from '../../shared/ui/navigation'
import { useSession } from '../session/session-context'
import { GroupWorkspaceCard } from './group-card'
import { groupDetailsQuery } from './groups-api'
import './groups.css'

export function GroupPage() {
  const { groupId = '' } = useParams()
  const { session } = useSession()
  const token = session?.token ?? ''
  const group = useQuery(groupDetailsQuery(groupId, token))
  useDocumentTitle(group.data?.name ?? '小组')

  return (
    <section className="oc-page-frame oc-group-page">
      <BackLink to="/groups">返回我的小组</BackLink>
      {group.isPending ? (
        <SkeletonRows label="正在加载小组…" />
      ) : group.isError ? (
        <RequestProblem
          error={group.error}
          retry={() => void group.refetch()}
          title="小组没有读到"
        />
      ) : (
        <GroupWorkspaceCard key={groupId} data={group.data} token={token} />
      )}
    </section>
  )
}
