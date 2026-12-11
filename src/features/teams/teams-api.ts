import { queryOptions } from '@tanstack/react-query'
import { deleteApi, readApi } from '../../shared/api'

export interface TeamFields {
  name: string
  description: string | null
}

export interface Team {
  id: string
  name: string
  description?: string | null
  leaderAgentId?: string | null
}

export interface AgentSummary {
  id: string
  name: string
  isEnabled: boolean
}

export interface TeamDetails extends Team {
  agents: AgentSummary[]
}

export type ResponseDetail = 1 | 2 | 3

export interface AgentPreferences {
  preferredLanguage?: string | null
  responseDetail?: ResponseDetail | null
  workingStyle?: string | null
}

export interface TeamAgent extends AgentSummary {
  preferences: AgentPreferences
}

export interface AgentCredentials {
  username: string
  password: string
  name: string | null
}

export interface AgentProfile {
  name: string
  preferences: AgentPreferences
}

interface TeamList {
  content: Team[]
  totalItems: number
  totalPages: number
}

export const teamsKeys = {
  lists: ['workspace', 'teams', 'list'] as const,
  detail: (id: string) => ['workspace', 'teams', 'detail', id] as const,
  agent: (id: string, agentId: string) =>
    ['workspace', 'teams', 'agent', id, agentId] as const,
}

const teamPath = (id: string) => 'agent-team/' + encodeURIComponent(id)
const agentPath = (id: string, agentId: string) =>
  teamPath(id) + '/agents/' + encodeURIComponent(agentId)

export function teamHref(id: string) {
  return '/teams/' + encodeURIComponent(id)
}

export function agentHref(id: string, agentId: string) {
  return teamHref(id) + '/agents/' + encodeURIComponent(agentId)
}

export function teamListQuery(page: number, token: string) {
  return queryOptions({
    queryKey: [...teamsKeys.lists, page],
    queryFn: ({ signal }) =>
      readApi<TeamList>(
        'agent-team?pageSize=20&pageIndex=' + String(page - 1),
        { token, signal },
      ),
  })
}

export function teamDetailsQuery(id: string, token: string) {
  return queryOptions({
    queryKey: teamsKeys.detail(id),
    queryFn: ({ signal }) =>
      readApi<TeamDetails>(teamPath(id), { token, signal }),
  })
}

export function teamAgentQuery(id: string, agentId: string, token: string) {
  return queryOptions({
    queryKey: teamsKeys.agent(id, agentId),
    queryFn: ({ signal }) =>
      readApi<TeamAgent>(agentPath(id, agentId), { token, signal }),
  })
}

export function createTeam(body: TeamFields, token: string) {
  return readApi<Team>('agent-team', { token, body })
}

export function updateTeam(id: string, body: TeamFields, token: string) {
  return readApi<Team>(teamPath(id), { token, body, method: 'PUT' })
}

export function createTeamAgent(
  id: string,
  body: AgentCredentials,
  token: string,
) {
  return readApi<TeamAgent>(teamPath(id) + '/agents', { token, body })
}

export function updateTeamAgent(
  id: string,
  agentId: string,
  body: AgentProfile,
  token: string,
) {
  return readApi<TeamAgent>(agentPath(id, agentId), {
    token,
    body,
    method: 'PUT',
  })
}

export function setTeamLeader(
  id: string,
  agentId: string | null,
  token: string,
) {
  return readApi<Team>(teamPath(id) + '/leader', {
    token,
    body: { agentId },
    method: 'PUT',
  })
}

export function removeTeamAgent(id: string, agentId: string, token: string) {
  return deleteApi(agentPath(id, agentId), token)
}
