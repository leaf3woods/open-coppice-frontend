import { queryOptions } from '@tanstack/react-query'
import { readApi, postApi } from '../../shared/api'

export interface TrustedDevice {
  id: string
  name: string
  paired: boolean
  expiresUtc: string
  agents: { agentId: string; groupId?: string | null }[]
  pending?: {
    id: string
    name: string
    profile: string | null
    expiresUtc?: string
  } | null
}

export function trustedDevicesQuery(username: string, token: string) {
  return queryOptions({
    queryKey: ['trusted-devices', username],
    refetchInterval: 15000,
    queryFn: ({ signal }) =>
      readApi<TrustedDevice[]>('trusted-devices', { token, signal }),
  })
}

export function decideRecruitment(
  deviceId: string,
  requestId: string,
  approve: boolean,
  token: string,
) {
  return postApi(
    'trusted-devices/' +
      encodeURIComponent(deviceId) +
      '/requests/' +
      encodeURIComponent(requestId) +
      (approve ? '/approve' : '/reject'),
    token,
  )
}
