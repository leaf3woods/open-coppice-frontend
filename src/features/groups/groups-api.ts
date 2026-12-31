import { queryOptions } from '@tanstack/react-query'
import { deleteApi, readApi } from '../../shared/api'

export interface GroupProject {
  id?: string
  name: string
  description: string | null
  instructions: string | null
  repositories: string[]
}

export interface GroupFields {
  instructions: string | null
  projects: GroupProject[]
  name: string
  description: string | null
}

export interface Group {
  instructions?: string | null
  projects?: GroupProject[]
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

export interface GroupDetails extends Group {
  knowledgeTopics?: KnowledgeTopic[]
  agents: AgentSummary[]
  activeAgent?: GroupAgent | null
}

export type ResponseDetail = 1 | 2 | 3

export interface AgentPreferences {
  model?: string | null
  reasoningEffort?: string | null
  preferredLanguage?: string | null
  responseDetail?: ResponseDetail | null
  workingStyle?: string | null
}

export interface GroupAgent extends AgentSummary {
  isGroupLeader?: boolean
  preferences: AgentPreferences
}

export interface AgentProfile {
  profile?: string
  name: string
  preferences: AgentPreferences
}

interface GroupList {
  content: GroupDetails[]
  totalItems: number
  totalPages: number
}

export const groupsKeys = {
  all: ['workspace', 'groups'] as const,
  lists: () => [...groupsKeys.all, 'list'] as const,
  detail: (id: string) => [...groupsKeys.all, 'detail', id] as const,
  agents: (id: string) => [...groupsKeys.all, 'agent', id] as const,
  agent: (id: string, agentId: string) =>
    [...groupsKeys.agents(id), agentId] as const,
}

const groupPath = (id: string) => 'agent-group/' + encodeURIComponent(id)
const agentPath = (id: string, agentId: string) =>
  groupPath(id) + '/agents/' + encodeURIComponent(agentId)

export function groupHref(id: string) {
  return '/groups/' + encodeURIComponent(id)
}

export function agentHref(id: string, agentId: string) {
  return groupHref(id) + '/agents/' + encodeURIComponent(agentId)
}

export function groupListQuery(page: number, token: string) {
  return queryOptions({
    queryKey: [...groupsKeys.lists(), page],
    queryFn: ({ signal }) =>
      readApi<GroupList>(
        'agent-group/cards?pageSize=20&pageIndex=' + String(page - 1),
        { token, signal },
      ),
  })
}

export function groupDetailsQuery(id: string, token: string) {
  return queryOptions({
    queryKey: groupsKeys.detail(id),
    queryFn: ({ signal }) =>
      readApi<GroupDetails>(groupPath(id), { token, signal }),
  })
}

export function groupAgentQuery(id: string, agentId: string, token: string) {
  return queryOptions({
    queryKey: groupsKeys.agent(id, agentId),
    queryFn: ({ signal }) =>
      readApi<GroupAgent>(agentPath(id, agentId), { token, signal }),
  })
}

export function promptPreviewQuery(id: string, agentId: string, token: string) {
  return queryOptions({
    queryKey: [...groupsKeys.agent(id, agentId), 'prompt'],
    queryFn: ({ signal }) =>
      readApi<string>(agentPath(id, agentId) + '/prompt', { token, signal }),
    gcTime: 0,
    staleTime: 0,
  })
}

interface AssistantAppointmentState {
  agent?: GroupAgent | null
  topicId?: string | null
  contributorAgentIds?: string[]
}

const assistantPath = 'assistant-appointment'
const assistantKey = ['workspace', assistantPath] as const

export function assistantQuery(token: string) {
  return queryOptions({
    queryKey: assistantKey,
    queryFn: ({ signal }) =>
      readApi<AssistantAppointmentState>(assistantPath, { token, signal }),
  })
}

export function appointAssistant(token: string, agentId: string | null) {
  return readApi<AssistantAppointmentState>(assistantPath, {
    token,
    method: 'PUT',
    body: { agentId },
  })
}

export function grantAssistantTopic(token: string, ids: string[]) {
  return readApi<AssistantAppointmentState>(assistantPath + '/contributors', {
    token,
    method: 'PUT',
    body: ids,
  })
}

export function ownedAgentsQuery(token: string) {
  return queryOptions({
    queryKey: [...groupsKeys.all, 'owned'],
    queryFn: ({ signal }) =>
      readApi<AgentSummary[]>('agent-group/agents', { token, signal }),
  })
}

export function createIndependent(body: AgentProfile, token: string) {
  return readApi<GroupAgent>('agent-group/agents', { token, body })
}

export function addMember(id: string, agentId: string, token: string) {
  return readApi<string>(
    groupPath(id) + '/members/' + encodeURIComponent(agentId),
    { token, method: 'PUT' },
  )
}

export function disbandGroup(id: string, token: string) {
  return deleteApi(groupPath(id), token)
}

export function createGroup(body: GroupFields, token: string) {
  return readApi<Group>('agent-group', { token, body })
}

export function updateGroup(id: string, body: GroupFields, token: string) {
  return readApi<Group>(groupPath(id), { token, body, method: 'PUT' })
}

export function updateKnowledge(id: string, topicIds: string[], token: string) {
  return readApi<KnowledgeTopic[]>(groupPath(id) + '/knowledge', {
    token,
    body: { topicIds },
    method: 'PUT',
  })
}

export function createGroupAgent(
  id: string,
  body: AgentProfile,
  token: string,
) {
  return readApi<GroupAgent>(groupPath(id) + '/agents', { token, body })
}

export function updateGroupAgent(
  id: string,
  agentId: string,
  body: AgentProfile,
  token: string,
) {
  return readApi<GroupAgent>(agentPath(id, agentId), {
    token,
    body,
    method: 'PUT',
  })
}

export function setGroupLeader(
  id: string,
  agentId: string | null,
  token: string,
) {
  return readApi<Group>(groupPath(id) + '/leader', {
    token,
    body: { agentId },
    method: 'PUT',
  })
}

export function removeGroupAgent(id: string, agentId: string, token: string) {
  return deleteApi(agentPath(id, agentId), token)
}
