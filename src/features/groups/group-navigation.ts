import { groupHref } from './groups-api'

export interface AgentEntry {
  fromCard?: true
  fromProfile?: true
  listPage?: number
}

export function groupListPage(value: string | null) {
  const page = Number(value)
  return Number.isSafeInteger(page) && page > 0 && page <= 21_474_837 ? page : 1
}

export function readAgentEntry(value: unknown): AgentEntry {
  if (typeof value !== 'object' || value === null) return {}
  const entry: AgentEntry = {}
  if ('fromCard' in value && value.fromCard === true) entry.fromCard = true
  if ('fromProfile' in value && value.fromProfile === true)
    entry.fromProfile = true
  if ('listPage' in value && typeof value.listPage === 'number') {
    entry.listPage = groupListPage(String(value.listPage))
  }
  return entry
}

export function groupCardId(groupId: string) {
  return 'group-' + groupId
}

export function groupCardHref(
  groupId: string,
  agentId?: string,
  page?: number,
) {
  const params = new URLSearchParams()
  if (agentId) params.set('agent', agentId)
  if (page === undefined) {
    return groupHref(groupId) + (params.size ? '?' + params.toString() : '')
  }
  if (page > 1) params.set('page', String(page))
  params.set('group', groupId)
  return '/groups?' + params.toString() + '#' + groupCardId(groupId)
}
