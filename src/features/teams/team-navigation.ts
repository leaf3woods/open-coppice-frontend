import { teamHref } from './teams-api'

export interface AgentEntry {
  fromCard?: true
  fromProfile?: true
  listPage?: number
}

export function teamListPage(value: string | null) {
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
    entry.listPage = teamListPage(String(value.listPage))
  }
  return entry
}

export function teamCardId(teamId: string) {
  return 'team-' + teamId
}

export function teamCardHref(teamId: string, agentId?: string, page?: number) {
  const params = new URLSearchParams()
  if (agentId) params.set('agent', agentId)
  if (page === undefined) {
    return teamHref(teamId) + (params.size ? '?' + params.toString() : '')
  }
  if (page > 1) params.set('page', String(page))
  params.set('team', teamId)
  return '/teams?' + params.toString() + '#' + teamCardId(teamId)
}
