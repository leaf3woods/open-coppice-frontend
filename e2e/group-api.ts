import { expect, type Page } from '@playwright/test'
import { respond, requestBody, asRecord } from './support'
export const groupId = 'group-1'
export const agentId = 'agent-1'
function textField(value: unknown, fallback = '') {
  return typeof value === 'string' ? value : fallback
}

function nullableText(value: unknown) {
  return typeof value === 'string' ? value : null
}

interface GroupRecord {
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

export async function mockGroupApi(
  page: Page,
  options: { group?: GroupRecord; agents?: AgentRecord[] } = {},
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
  let group = options.group
  const agents = [...(options.agents ?? [])]
  const owned: AgentRecord[] = []
  const calls = {
    groupUpdates: [] as Record<string, unknown>[],
    agentCreates: [] as Record<string, unknown>[],
    agentUpdates: [] as Record<string, unknown>[],
    leader: [] as (string | null)[],
    deletes: 0,
  }

  await page.route('**/api/trusted-devices', (route) => respond(route, []))
  await page.route('**/api/agent-group**', async (route) => {
    const request = route.request()
    expect(request.headers().authorization).toBe('Bearer test-token')
    const pathname = new URL(request.url()).pathname
    const relative = pathname.replace(/^\/api\/agent-group/, '')
    const parts = relative.split('/').filter(Boolean)
    const method = request.method()

    if (parts.length === 0 || parts[0] === 'cards') {
      if (method === 'GET') {
        return respond(route, {
          content: group
            ? [
                {
                  ...group,
                  agents,
                  activeAgent:
                    agents.find((agent) => agent.id === group?.leaderAgentId) ??
                    agents[0],
                },
              ]
            : [],
          totalItems: group ? 1 : 0,
          totalPages: group ? 1 : 0,
        })
      }
      if (method === 'POST') {
        const body = requestBody(route)
        group = {
          id: groupId,
          name: textField(body.name),
          instructions: nullableText(body.instructions),
          description: nullableText(body.description),
          workspace: nullableText(body.workspace),
          leaderAgentId: null,
        }
        return respond(route, group, 201)
      }
    }

    if (parts[0] === 'agents') {
      if (parts[1] === 'directory' && method === 'GET')
        return respond(
          route,
          owned.map((agent) => ({
            ...agent,
            creationTime: '2026-01-01T00:00:00Z',
            isAssistant: false,
            groups:
              group && agents.some((item) => item.id === agent.id)
                ? [
                    {
                      id: group.id,
                      name: group.name,
                      isGroupLeader: group.leaderAgentId === agent.id,
                    },
                  ]
                : [],
            articleCount: 0,
            skillCount: 0,
            memoryCount: 0,
            discussionCount: 0,
            lastActivityUtc: null,
          })),
        )
      if (method === 'GET') return respond(route, owned)
      const agent = {
        id: agentId,
        name: textField(requestBody(route).name),
        isEnabled: true,
        profile: '',
        preferences: {},
      }
      owned.push(agent)
      return respond(route, agent)
    }
    if (parts[0] === groupId && parts[1] === 'members' && method === 'PUT') {
      const agent = owned.find((item) => item.id === parts[2])
      if (!agent) return route.fulfill({ status: 404 })
      agents.push(agent)
      return respond(route, groupId)
    }
    if (parts[0] === groupId && parts.length === 1 && method === 'DELETE') {
      group = undefined
      return route.fulfill({ status: 204 })
    }
    if (parts[0] === 'knowledge-options') return respond(route, optionsList)
    if (parts[0] === groupId && parts[1] === 'knowledge' && method === 'PUT') {
      const ids = requestBody(route).topicIds
      if (!Array.isArray(ids)) throw new Error('Missing topicIds')
      knowledgeTopics = optionsList.filter((topic) => ids.includes(topic.id))
      return respond(route, knowledgeTopics)
    }

    if (parts[0] !== groupId) {
      throw new Error('Unexpected Group path: ' + pathname)
    }

    if (parts.length === 1) {
      if (!group) return route.fulfill({ status: 404 })
      if (method === 'GET') {
        return respond(route, {
          ...group,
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
        calls.groupUpdates.push(body)
        group = {
          ...group,
          name: textField(body.name, group.name),
          instructions: nullableText(body.instructions),
          description: nullableText(body.description),
          workspace: nullableText(body.workspace),
        }
        return respond(route, group)
      }
    }

    if (parts[1] === 'leader' && method === 'PUT') {
      if (!group) return route.fulfill({ status: 404 })
      const body = requestBody(route)
      const leaderValue =
        body.agentId === null || typeof body.agentId === 'string'
          ? body.agentId
          : null
      calls.leader.push(leaderValue)
      group = { ...group, leaderAgentId: leaderValue }
      return respond(route, group)
    }

    if (parts[1] === 'agents' && parts.length === 2 && method === 'POST') {
      if (!group) return route.fulfill({ status: 404 })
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
          isGroupLeader: false,
          preferences: agent.preferences,
        },
        201,
      )
    }

    if (parts[1] === 'agents' && parts[2]) {
      const currentAgent = agents.find((agent) => agent.id === parts[2])
      if (!group || !currentAgent) return route.fulfill({ status: 404 })
      const currentPath = parts[3]
      if (currentPath === 'prompt' && method === 'GET') {
        return respond(
          route,
          '# 小组工作要求\n\n' +
            (group.instructions ?? '') +
            '\n\n# Agent 角色\n\n' +
            currentAgent.name,
        )
      }
      if (currentPath) {
        throw new Error('Unexpected Agent path: ' + pathname)
      }
      if (method === 'GET') {
        return respond(route, {
          id: currentAgent.id,
          name: currentAgent.name,
          isEnabled: currentAgent.isEnabled,
          profile: currentAgent.profile,
          isGroupLeader: group.leaderAgentId === currentAgent.id,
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
          isGroupLeader: group.leaderAgentId === currentAgent.id,
          preferences: currentAgent.preferences,
        })
      }
      if (method === 'DELETE') {
        calls.deletes += 1
        agents.splice(agents.indexOf(currentAgent), 1)
        if (group.leaderAgentId === currentAgent.id) {
          group = { ...group, leaderAgentId: null }
        }
        return route.fulfill({ status: 204 })
      }
    }

    throw new Error('Unexpected Group request: ' + method + ' ' + pathname)
  })

  return {
    calls,
    getGroup: () => group,
    getAgents: () => agents,
  }
}
