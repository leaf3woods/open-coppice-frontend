import type { AgentPreferences, ResponseDetail } from './groups-api'

export interface AgentFormPayload {
  name: string
  profile: string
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
    profile: payload.profile,
    preferences: payload.preferences,
  }
}
