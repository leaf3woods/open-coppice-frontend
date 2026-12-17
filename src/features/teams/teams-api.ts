import { queryOptions } from '@tanstack/react-query'
import { ApiError, deleteApi, readApi } from '../../shared/api'

export interface AccessRequest {
  allowRecruitment?: boolean
  lifetimeHours: number
  includePrivate: boolean
}
export interface IssuedKey {
  allowRecruitment: boolean
  key: string
  expiresAt: string
  includePrivate: boolean
}

export interface TeamFields {
  instructions: string | null
  workspace: string | null
  name: string
  description: string | null
}

export interface Team {
  instructions?: string | null
  workspace?: string | null
  id: string
  name: string
  description?: string | null
  leaderAgentId?: string | null
}

export interface AgentSummary {
  id: string
  name: string
  isEnabled: boolean
  profile?: string | null
}

export interface KnowledgeTopic {
  parentId: string | null
  code: string
  id: string
  name: string
  isEnabled: boolean
}

export interface TeamDetails extends Team {
  knowledgeTopics?: KnowledgeTopic[]
  agents: AgentSummary[]
  activeAgent?: TeamAgent | null
}

export type ResponseDetail = 1 | 2 | 3

export interface AgentPreferences {
  model?: string | null
  reasoningEffort?: string | null
  preferredLanguage?: string | null
  responseDetail?: ResponseDetail | null
  workingStyle?: string | null
}

export interface TeamAgent extends AgentSummary {
  isTeamLeader?: boolean
  preferences: AgentPreferences
}

export interface AgentCredentials {
  preferences: AgentPreferences
  profile?: string
  name: string
}

export interface AgentProfile {
  profile?: string
  name: string
  preferences: AgentPreferences
}

interface TeamList {
  content: TeamDetails[]
  totalItems: number
  totalPages: number
}

export const teamsKeys = {
  all: ['workspace', 'teams'] as const,
  lists: () => [...teamsKeys.all, 'list'] as const,
  detail: (id: string) => [...teamsKeys.all, 'detail', id] as const,
  agents: (id: string) => [...teamsKeys.all, 'agent', id] as const,
  agent: (id: string, agentId: string) =>
    [...teamsKeys.agents(id), agentId] as const,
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
    queryKey: [...teamsKeys.lists(), page],
    queryFn: ({ signal }) =>
      readApi<TeamList>(
        'agent-team/cards?pageSize=20&pageIndex=' + String(page - 1),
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

export function promptPreviewQuery(id: string, agentId: string, token: string) {
  return queryOptions({
    queryKey: [...teamsKeys.agent(id, agentId), 'prompt'],
    queryFn: ({ signal }) =>
      readApi<string>(agentPath(id, agentId) + '/prompt', { token, signal }),
    gcTime: 0,
    staleTime: 0,
  })
}

interface AssistantProfile {
  agent?: TeamAgent | null
}

const assistantPath = 'personal-assistant'
const assistantKey = ['workspace', assistantPath] as const

export function assistantQuery(token: string) {
  return queryOptions({
    queryKey: assistantKey,
    queryFn: ({ signal }) =>
      readApi<AssistantProfile>(assistantPath, { token, signal }),
  })
}

export function assistantPromptQuery(token: string) {
  return queryOptions({
    queryKey: [...assistantKey, 'prompt'],
    queryFn: ({ signal }) =>
      readApi<string>(assistantPath + '/prompt', { token, signal }),
    gcTime: 0,
    staleTime: 0,
  })
}

export function saveAssistant(token: string, body?: AgentProfile) {
  return readApi<AssistantProfile>(
    assistantPath,
    body ? { method: 'PUT', token, body } : { method: 'POST', token },
  )
}

export function createTeam(body: TeamFields, token: string) {
  return readApi<Team>('agent-team', { token, body })
}

export function updateTeam(id: string, body: TeamFields, token: string) {
  return readApi<Team>(teamPath(id), { token, body, method: 'PUT' })
}

export function updateKnowledge(id: string, topicIds: string[], token: string) {
  return readApi<KnowledgeTopic[]>(teamPath(id) + '/knowledge', {
    token,
    body: { topicIds },
    method: 'PUT',
  })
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

export async function issueAgentKey(
  teamId: string,
  agentId: string,
  body: AccessRequest,
  token: string,
): Promise<IssuedKey> {
  const data = await readApi<IssuedKey & { agentId: string }>(
    agentPath(teamId, agentId) + '/access-key',
    { body, token },
  )
  if (
    typeof data.agentId !== 'string' ||
    data.agentId.toLowerCase() !== agentId.toLowerCase() ||
    typeof data.key !== 'string' ||
    !data.key ||
    data.includePrivate !== body.includePrivate ||
    data.allowRecruitment !== (body.allowRecruitment ?? false) ||
    !Number.isFinite(Date.parse(data.expiresAt))
  ) {
    throw new ApiError(502, '未能核对签发结果，请撤销凭证后重试。')
  }
  return data
}

export function revokeAgentKey(teamId: string, agentId: string, token: string) {
  return deleteApi(agentPath(teamId, agentId) + '/access-key', token)
}
