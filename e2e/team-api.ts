import { expect, type Page } from '@playwright/test'
import { respond, requestBody, asRecord } from './support'
export const teamId = 'team-1'
export const agentId = 'agent-1'
function textField(value: unknown, fallback = '') {
  return typeof value === 'string' ? value : fallback
}

function nullableText(value: unknown) {
  return typeof value === 'string' ? value : null
}

interface TeamRecord {
  id: string
  name: string
  instructions?: string | null
  description: string | null
  workspace: string | null
  leaderAgentId: string | null
}

interface AgentRecord {
  id: string
  name: string
  isEnabled: boolean
  profile: string
  preferences: Record<string, unknown>
}

export async function mockTeamApi(
  page: Page,
  options: { team?: TeamRecord; agents?: AgentRecord[] } = {},
) {
  const optionsList = [
    { id: 'rwc', name: 'RWC', isEnabled: true, code: 'rwc', parentId: null },
    {
      id: 'child',
      name: '架构',
      code: 'rwc.arch',
      parentId: 'rwc',
      isEnabled: true,
    },
  ]
  let knowledgeTopics: typeof optionsList = []
  let team = options.team
  const agents = [...(options.agents ?? [])]
  const calls = {
    teamUpdates: [] as Record<string, unknown>[],
    agentCreates: [] as Record<string, unknown>[],
    agentUpdates: [] as Record<string, unknown>[],
    leader: [] as (string | null)[],
    deletes: 0,
    issueBodies: [] as Record<string, unknown>[],
    revokes: 0,
  }
  const secret = 'test-only-credential-not-a-real-key'

  await page.route('**/api/agent-team**', async (route) => {
    const request = route.request()
    expect(request.headers().authorization).toBe('Bearer test-token')
    const pathname = new URL(request.url()).pathname
    const relative = pathname.replace(/^\/api\/agent-team/, '')
    const parts = relative.split('/').filter(Boolean)
    const method = request.method()

    if (parts.length === 0 || parts[0] === 'cards') {
      if (method === 'GET') {
        return respond(route, {
          content: team
            ? [
                {
                  ...team,
                  agents,
                  activeAgent:
                    agents.find((agent) => agent.id === team?.leaderAgentId) ??
                    agents[0],
                },
              ]
            : [],
          totalItems: team ? 1 : 0,
          totalPages: team ? 1 : 0,
        })
      }
      if (method === 'POST') {
        const body = requestBody(route)
        team = {
          id: teamId,
          name: textField(body.name),
          instructions: nullableText(body.instructions),
          description: nullableText(body.description),
          workspace: nullableText(body.workspace),
          leaderAgentId: null,
        }
        return respond(route, team, 201)
      }
    }

    if (parts[0] === 'knowledge-options') return respond(route, optionsList)
    if (parts[0] === teamId && parts[1] === 'knowledge' && method === 'PUT') {
      const ids = requestBody(route).topicIds
      if (!Array.isArray(ids)) throw new Error('Missing topicIds')
      knowledgeTopics = optionsList.filter((topic) => ids.includes(topic.id))
      return respond(route, knowledgeTopics)
    }

    if (parts[0] !== teamId) {
      throw new Error('Unexpected Team path: ' + pathname)
    }

    if (parts.length === 1) {
      if (!team) return route.fulfill({ status: 404 })
      if (method === 'GET') {
        return respond(route, {
          ...team,
          knowledgeTopics,
          agents: agents.map((agent) => ({
            id: agent.id,
            name: agent.name,
            isEnabled: agent.isEnabled,
            profile: agent.profile,
          })),
        })
      }
      if (method === 'PUT') {
        const body = requestBody(route)
        calls.teamUpdates.push(body)
        team = {
          ...team,
          name: textField(body.name, team.name),
          instructions: nullableText(body.instructions),
          description: nullableText(body.description),
          workspace: nullableText(body.workspace),
        }
        return respond(route, team)
      }
    }

    if (parts[1] === 'leader' && method === 'PUT') {
      if (!team) return route.fulfill({ status: 404 })
      const body = requestBody(route)
      const leaderValue =
        body.agentId === null || typeof body.agentId === 'string'
          ? body.agentId
          : null
      calls.leader.push(leaderValue)
      team = { ...team, leaderAgentId: leaderValue }
      return respond(route, team)
    }

    if (parts[1] === 'agents' && parts.length === 2 && method === 'POST') {
      if (!team) return route.fulfill({ status: 404 })
      const body = requestBody(route)
      calls.agentCreates.push(body)
      const agent: AgentRecord = {
        id: agentId,
        name: textField(body.name),
        isEnabled: true,
        profile: textField(body.profile),
        preferences: asRecord(body.preferences),
      }
      agents.push(agent)
      return respond(
        route,
        {
          id: agent.id,
          name: agent.name,
          isEnabled: agent.isEnabled,
          profile: agent.profile,
          isTeamLeader: false,
          preferences: agent.preferences,
        },
        201,
      )
    }

    if (parts[1] === 'agents' && parts[2]) {
      const currentAgent = agents.find((agent) => agent.id === parts[2])
      if (!team || !currentAgent) return route.fulfill({ status: 404 })
      const currentPath = parts[3]
      if (currentPath === 'prompt' && method === 'GET') {
        return respond(
          route,
          '# 团队工作要求\n\n' +
            (team.instructions ?? '') +
            '\n\n# Agent 角色\n\n' +
            currentAgent.name,
        )
      }
      if (currentPath === 'access-key') {
        if (method === 'POST') {
          const body = requestBody(route)
          calls.issueBodies.push(body)
          return respond(route, {
            agentId: currentAgent.id,
            key: secret,
            expiresAt: '2027-01-01T00:00:00Z',
            includePrivate: body.includePrivate === true,
            allowRecruitment: body.allowRecruitment === true,
          })
        }
        calls.revokes += 1
        return route.fulfill({ status: 204 })
      }
      if (method === 'GET') {
        return respond(route, {
          id: currentAgent.id,
          name: currentAgent.name,
          isEnabled: currentAgent.isEnabled,
          profile: currentAgent.profile,
          isTeamLeader: team.leaderAgentId === currentAgent.id,
          preferences: currentAgent.preferences,
        })
      }
      if (method === 'PUT') {
        const body = requestBody(route)
        calls.agentUpdates.push(body)
        currentAgent.name = textField(body.name, currentAgent.name)
        currentAgent.profile = textField(body.profile, currentAgent.profile)
        currentAgent.preferences = asRecord(body.preferences)
        return respond(route, {
          id: currentAgent.id,
          name: currentAgent.name,
          isEnabled: currentAgent.isEnabled,
          profile: currentAgent.profile,
          isTeamLeader: team.leaderAgentId === currentAgent.id,
          preferences: currentAgent.preferences,
        })
      }
      if (method === 'DELETE') {
        calls.deletes += 1
        agents.splice(agents.indexOf(currentAgent), 1)
        if (team.leaderAgentId === currentAgent.id) {
          team = { ...team, leaderAgentId: null }
        }
        return route.fulfill({ status: 204 })
      }
    }

    throw new Error('Unexpected Team request: ' + method + ' ' + pathname)
  })

  return {
    calls,
    secret,
    getTeam: () => team,
    getAgents: () => agents,
  }
}
