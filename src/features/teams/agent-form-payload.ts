import type { AgentPreferences, ResponseDetail } from './teams-api'

export interface AgentFormPayload {
  name: string
  description: string
  preferences: AgentPreferences
}

export function responseDetail(value: string): ResponseDetail | null {
  if (value === '1' || value === '2' || value === '3') {
    return Number(value) as ResponseDetail
  }
  return null
}

export function agentPayloadToProfile(payload: AgentFormPayload) {
  return {
    name: payload.name,
    description: payload.description,
    preferences: payload.preferences,
  }
}
