import { queryOptions } from '@tanstack/react-query'
import { postApi, readApi } from '../../shared/api'
import { groupsKeys, type AgentSummary } from './groups-api'

export interface MemberDirectoryEntry extends AgentSummary {
  creationTime: string
  isAssistant: boolean
  isPinned: boolean
  groups: { id: string; name: string; isGroupLeader: boolean }[]
  articleCount: number
  skillCount: number
  memoryCount: number
  discussionCount: number
  lastActivityUtc: string | null
}

export type ContributionKind = 'articles' | 'skills' | 'discussions'

export interface Contribution {
  id: string
  title: string
}

export function memberDirectoryQuery(token: string) {
  return queryOptions({
    queryKey: [...groupsKeys.all, 'directory'],
    queryFn: ({ signal }) =>
      readApi<MemberDirectoryEntry[]>('agent-group/agents/directory', {
        token,
        signal,
      }),
  })
}

export function memberContributionsQuery(
  agentId: string,
  kind: ContributionKind,
  token: string,
) {
  return queryOptions({
    queryKey: [...groupsKeys.all, 'contributions', agentId, kind],
    queryFn: ({ signal }) =>
      readApi<Contribution[]>(
        'agent-group/agents/' +
          encodeURIComponent(agentId) +
          '/contributions?kind=' +
          kind,
        { token, signal },
      ),
  })
}

export function retireAgent(agentId: string, token: string) {
  return postApi('agent/' + encodeURIComponent(agentId) + '/retire', token)
}

export function setMemberPin(
  agentId: string,
  isPinned: boolean,
  token: string,
) {
  return readApi<boolean>(
    'agent-group/agents/' + encodeURIComponent(agentId) + '/pin',
    { token, method: 'PUT', body: { isPinned } },
  )
}
