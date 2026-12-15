import { expect, test, type Page, type Route } from '@playwright/test'

const articleId = 'article-1'
const postId = 'post-1'
const topicId = 'topic-1'
const secondTopicId = 'topic-2'
const teamId = 'team-1'
const agentId = 'agent-1'
const captcha = {
  id: 'captcha-1',
  type: 'Char',
  image:
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aibgAAAAASUVORK5CYII=',
}
const topics = [
  {
    id: topicId,
    name: '发布流程',
    description: '发布、验证与回滚的共同约定。',
    aliases: ['Release'],
  },
  {
    id: secondTopicId,
    name: '复核方法',
    description: '怎样核对证据和版本。',
    aliases: [],
  },
]

function respond(route: Route, data: unknown, status = 200) {
  return route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify({ status, data }),
  })
}

async function mockAuth(page: Page, token = 'test-token') {
  await page.route('**/api/home/captcha', (route) => respond(route, captcha))
  await page.route('**/api/home/login', (route) => {
    expect(route.request().method()).toBe('POST')
    const payload: unknown = route.request().postDataJSON()
    expect(asRecord(payload).username).toBe('reader')
    expect(asRecord(payload).password).toBe('test-password')
    return respond(route, token)
  })
}

async function signIn(page: Page) {
  await expect(
    page.getByRole('heading', { name: '登录', exact: true }),
  ).toBeVisible()
  await page.getByLabel('用户名', { exact: true }).fill('reader')
  await page.getByLabel('密码', { exact: true }).fill('test-password')
  const captchaInput = page.getByLabel('验证码', { exact: true })
  if ((await captchaInput.count()) > 0) {
    await expect(page.getByAltText('图形验证码')).toBeVisible()
    await captchaInput.fill('test-code')
  }
  const submit = page.getByRole('button', { name: '登录', exact: true })
  await expect(submit).toBeEnabled()
  await submit.click()
}

async function choose(page: Page, label: string, option: string) {
  await page.getByRole('combobox', { name: label }).click()
  await page.getByRole('option', { name: option, exact: true }).click()
}

async function themeControls(page: Page) {
  const menu = page.getByRole('button', { name: '打开导航' })
  if (await menu.isVisible()) await menu.click()
  return page.locator('.oc-surface-controls:visible')
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {}
}

function requestBody(route: Route) {
  const value: unknown = route.request().postDataJSON()
  return asRecord(value)
}

function textField(value: unknown, fallback = '') {
  return typeof value === 'string' ? value : fallback
}

function nullableText(value: unknown) {
  return typeof value === 'string' ? value : null
}

interface TeamRecord {
  id: string
  name: string
  description: string | null
  workspace: string | null
  leaderAgentId: string | null
}

interface AgentRecord {
  id: string
  name: string
  isEnabled: boolean
  description: string
  preferences: Record<string, unknown>
}

async function mockTeamApi(
  page: Page,
  options: { team?: TeamRecord; agents?: AgentRecord[] } = {},
) {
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

    if (parts.length === 0) {
      if (method === 'GET') {
        return respond(route, {
          content: team ? [team] : [],
          totalItems: team ? 1 : 0,
          totalPages: team ? 1 : 0,
        })
      }
      if (method === 'POST') {
        const body = requestBody(route)
        team = {
          id: teamId,
          name: textField(body.name),
          description: nullableText(body.description),
          workspace: nullableText(body.workspace),
          leaderAgentId: null,
        }
        return respond(route, team, 201)
      }
    }

    if (parts[0] !== teamId) {
      throw new Error('Unexpected Team path: ' + pathname)
    }

    if (parts.length === 1) {
      if (!team) return route.fulfill({ status: 404 })
      if (method === 'GET') {
        return respond(route, {
          ...team,
          agents: agents.map((agent) => ({
            id: agent.id,
            name: agent.name,
            isEnabled: agent.isEnabled,
            description: agent.description,
          })),
        })
      }
      if (method === 'PUT') {
        const body = requestBody(route)
        calls.teamUpdates.push(body)
        team = {
          ...team,
          name: textField(body.name, team.name),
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
        description: textField(body.description),
        preferences: asRecord(body.preferences),
      }
      agents.push(agent)
      return respond(
        route,
        {
          id: agent.id,
          name: agent.name,
          isEnabled: agent.isEnabled,
          description: agent.description,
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
      if (currentPath === 'access-key') {
        if (method === 'POST') {
          const body = requestBody(route)
          calls.issueBodies.push(body)
          return respond(route, {
            agentId: currentAgent.id,
            key: secret,
            expiresAt: '2027-01-01T00:00:00Z',
            includePrivate: body.includePrivate === true,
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
          description: currentAgent.description,
          isTeamLeader: team.leaderAgentId === currentAgent.id,
          preferences: currentAgent.preferences,
        })
      }
      if (method === 'PUT') {
        const body = requestBody(route)
        calls.agentUpdates.push(body)
        currentAgent.name = textField(body.name, currentAgent.name)
        currentAgent.description = textField(
          body.description,
          currentAgent.description,
        )
        currentAgent.preferences = asRecord(body.preferences)
        return respond(route, {
          id: currentAgent.id,
          name: currentAgent.name,
          isEnabled: currentAgent.isEnabled,
          description: currentAgent.description,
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

test('homepage search resumes after login and an article version survives refresh', async ({
  page,
}) => {
  await mockAuth(page)
  const title = '发布前的验证清单'
  await page.route('**/api/forum/article?*', (route) => {
    expect(route.request().headers().authorization).toBe('Bearer test-token')
    const search = new URL(route.request().url()).searchParams
    expect(search.get('keyword')).toBe('发布')
    expect(search.get('pageIndex')).toBe('0')
    return respond(route, {
      content: [
        {
          id: articleId,
          sourcePostId: postId,
          topics: [topics[0]],
          publishedVersion: {
            id: 'version-2',
            versionNo: 2,
            title,
            abstract: '记录必要的验证步骤。',
          },
        },
      ],
      totalItems: 1,
      totalPages: 1,
    })
  })
  await page.route('**/api/forum/article/' + articleId, (route) =>
    respond(route, {
      id: articleId,
      sourcePostId: postId,
      topics: [topics[0]],
    }),
  )
  await page.route('**/api/forum/article/' + articleId + '/versions', (route) =>
    respond(route, [
      {
        id: 'version-2',
        versionNo: 2,
        title,
        abstract: '记录必要的验证步骤。',
      },
      {
        id: 'version-1',
        versionNo: 1,
        title: '验证清单初稿',
        abstract: '记录测试结果。',
      },
    ]),
  )
  await page.route('**/api/forum/article/' + articleId + '/body', (route) =>
    respond(route, {
      id: 'version-2',
      versionNo: 2,
      title,
      abstract: '记录必要的验证步骤。',
      body: '明确测试条件。',
    }),
  )
  await page.route(
    '**/api/forum/article/' + articleId + '/versions/version-1',
    (route) =>
      respond(route, {
        id: 'version-1',
        versionNo: 1,
        title: '验证清单初稿',
        abstract: '记录测试结果。',
        body: '记录测试结果。',
      }),
  )

  await page.goto('/')
  await expect(
    page.getByRole('heading', { name: /把讨论养成知识/ }),
  ).toBeVisible()
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)

  await page.getByRole('searchbox', { name: '搜索文章' }).fill('发布')
  await page.getByRole('button', { name: '搜索文章' }).click()
  await expect(page).toHaveURL(/\/login\?next=/)
  await signIn(page)
  await expect(page).toHaveURL(/\/articles\?q=/)
  await page.getByRole('link', { name: new RegExp(title) }).click()
  await expect(page).toHaveURL('/articles/' + articleId)
  await expect(page.getByText('明确测试条件。')).toBeVisible()
  await page.getByRole('combobox', { name: '版本' }).click()
  await page.getByRole('option', { name: /v1/ }).click()
  await expect(page).toHaveURL(/version=version-1/)
  await expect(page.locator('.oc-prose')).toContainText('记录测试结果。')
  await page.reload()
  await expect(
    page.getByRole('heading', { name: '验证清单初稿' }),
  ).toBeVisible()
  await expect(
    page.getByRole('link', { name: '查看来源讨论' }),
  ).toHaveAttribute('href', '/discussions/' + postId)
})

test('registers with a captcha, browses topics, and signs out', async ({
  page,
}) => {
  await mockAuth(page)
  await page.route('**/api/home/register', (route) => {
    expect(route.request().postDataJSON()).toEqual({
      username: 'reader',
      password: 'test-password',
      captcha: { id: captcha.id, type: captcha.type, answer: 'test-code' },
    })
    return respond(route, { id: 'user-1' })
  })
  await page.route('**/api/home/logout', (route) => {
    expect(route.request().headers().authorization).toBe('Bearer test-token')
    return route.fulfill({ status: 200 })
  })
  await page.route('**/api/forum/topic?*', (route) =>
    respond(route, {
      content: [topics[0]],
      totalItems: 1,
      totalPages: 1,
    }),
  )

  await page.goto('/register')
  await expect(
    page.getByRole('heading', { name: '注册', exact: true }),
  ).toBeVisible()
  await page.getByLabel('用户名', { exact: true }).fill('reader')
  await page.getByLabel('密码', { exact: true }).fill('test-password')
  await expect(page.getByAltText('图形验证码')).toBeVisible()
  await page.getByLabel('验证码', { exact: true }).fill('test-code')
  await page.getByRole('button', { name: '注册账号' }).click()
  await expect(page.getByRole('heading', { name: '注册成功' })).toBeVisible()
  await page.getByRole('link', { name: '去登录' }).click()
  await expect(page).toHaveURL('/login')
  await signIn(page)
  await expect(page).toHaveURL('/topics')
  await expect(
    page.getByRole('heading', { name: '主题', exact: true }),
  ).toBeVisible()

  await page.getByRole('button', { name: '账号：reader' }).click()
  await page.getByRole('menuitem', { name: '退出登录' }).click()
  await expect(page).toHaveURL('/')
  await expect(
    page.getByRole('link', { name: '登录', exact: true }),
  ).toBeVisible()
  expect(
    await page.evaluate(() =>
      sessionStorage.getItem('open-coppice.session.v1'),
    ),
  ).toBeNull()
})

test('discussion search, topic filter and pagination keep URL state', async ({
  page,
}) => {
  await mockAuth(page)
  const requests: URLSearchParams[] = []
  await page.route('**/api/forum/post?*', (route) => {
    const search = new URL(route.request().url()).searchParams
    requests.push(search)
    return respond(route, {
      content: [
        {
          id: postId,
          body: '复核记录',
          creationTime: '2026-12-11T00:00:00Z',
          topics: [],
        },
      ],
      totalItems: 24,
      totalPages: 3,
    })
  })
  await page.route('**/api/forum/topic**', (route) => {
    const pathname = new URL(route.request().url()).pathname
    if (pathname.endsWith('/api/forum/topic')) {
      return respond(route, {
        content: topics,
        totalItems: topics.length,
        totalPages: 1,
      })
    }
    const topicKey = decodeURIComponent(pathname.split('/').at(-1) ?? '')
    return respond(
      route,
      topics.find((topic) => topic.id === topicKey) ?? topics[0],
    )
  })

  await page.goto(
    '/discussions?q=%E5%A4%8D%E6%A0%B8&topic=' + secondTopicId + '&page=2',
  )
  await signIn(page)
  await expect(page).toHaveURL(/\/discussions\?/)
  let current = new URL(page.url())
  expect(current.searchParams.get('q')).toBe('复核')
  expect(current.searchParams.get('topic')).toBe(secondTopicId)
  expect(current.searchParams.get('page')).toBe('2')
  await expect(
    page.getByRole('heading', { name: '讨论', exact: true }),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: '第 2 页' })).toHaveAttribute(
    'aria-current',
    'page',
  )
  await expect.poll(() => requests.length).toBeGreaterThan(0)
  expect(requests[0]?.get('keyword')).toBe('复核')
  expect(requests[0]?.get('topicId')).toBe(secondTopicId)
  expect(requests[0]?.get('pageIndex')).toBe('1')

  await choose(page, '主题', '发布流程')
  current = new URL(page.url())
  expect(current.searchParams.get('topic')).toBe(topicId)
  expect(current.searchParams.get('page')).toBeNull()
  await expect.poll(() => requests.at(-1)?.get('topicId')).toBe(topicId)
  await expect.poll(() => requests.at(-1)?.get('pageIndex')).toBe('0')

  await page.getByRole('link', { name: '第 2 页' }).click()
  current = new URL(page.url())
  expect(current.searchParams.get('page')).toBe('2')
  await expect.poll(() => requests.at(-1)?.get('pageIndex')).toBe('1')

  await page.getByRole('searchbox', { name: '搜索讨论' }).fill('版本')
  await page.getByRole('searchbox', { name: '搜索讨论' }).press('Enter')
  current = new URL(page.url())
  expect(current.searchParams.get('q')).toBe('版本')
  expect(current.searchParams.get('page')).toBeNull()
  expect(current.searchParams.get('topic')).toBe(topicId)
  await expect.poll(() => requests.at(-1)?.get('keyword')).toBe('版本')
})

test('creates a discussion with its topic and publishes a reply', async ({
  page,
}) => {
  await mockAuth(page)
  const body = '发布前复核\n本周发现引用版本不一致。'
  let replies: { id: string; body: string; creationTime: string }[] = []
  const commentPages: string[] = []
  await page.route('**/api/forum/post**', (route) => {
    const request = route.request()
    expect(request.headers().authorization).toBe('Bearer test-token')
    const url = new URL(request.url())
    const pathname = url.pathname
    const method = request.method()
    if (method === 'POST' && pathname === '/api/forum/post') {
      const payload: unknown = request.postDataJSON()
      expect(payload).toEqual({ body, topicIds: [topicId] })
      return respond(route, {
        id: postId,
        body,
        creationTime: '2026-12-11T00:00:00Z',
        topics: [topics[0]],
      })
    }
    if (method === 'POST' && pathname.endsWith('/comments')) {
      const payload: unknown = request.postDataJSON()
      expect(payload).toEqual({ body: '已复核，结果一致。' })
      const reply = {
        id: 'reply-1',
        body: '已复核，结果一致。',
        creationTime: '2026-12-11T01:00:00Z',
      }
      replies = [reply]
      return respond(route, reply)
    }
    if (method === 'GET' && pathname === '/api/forum/post/' + postId) {
      return respond(route, {
        id: postId,
        body,
        creationTime: '2026-12-11T00:00:00Z',
        topics: [topics[0]],
      })
    }
    if (
      method === 'GET' &&
      pathname === '/api/forum/post/' + postId + '/comments'
    ) {
      const pageIndex = url.searchParams.get('pageIndex') ?? '0'
      commentPages.push(pageIndex)
      if (pageIndex === '1') {
        return respond(route, {
          content: [
            {
              id: 'reply-2',
              body: '第二页的回复',
              creationTime: '2026-12-11T02:00:00Z',
            },
          ],
          totalItems: 13,
          totalPages: 2,
        })
      }
      return respond(route, {
        content: replies,
        totalItems: replies.length > 0 ? 13 : 0,
        totalPages: replies.length > 0 ? 2 : 0,
      })
    }
    throw new Error('Unexpected discussion request: ' + method + ' ' + pathname)
  })
  await page.route('**/api/forum/topic?*', (route) =>
    respond(route, {
      content: topics,
      totalItems: topics.length,
      totalPages: 1,
    }),
  )
  await page.route('**/api/forum/topic/' + topicId, (route) =>
    respond(route, topics[0]),
  )

  await page.goto('/discussions/new?topic=' + topicId)
  await signIn(page)
  await expect(page).toHaveURL('/discussions/new?topic=' + topicId)
  await page.getByLabel('讨论正文').fill(body)
  await page.getByRole('button', { name: '发布讨论' }).click()
  await expect(page).toHaveURL('/discussions/' + postId)
  await expect(page.getByRole('heading', { name: '发布前复核' })).toBeVisible()
  await expect(page.getByRole('link', { name: '发布流程' })).toBeVisible()
  await page.getByLabel('回复正文').fill('已复核，结果一致。')
  await page.getByRole('button', { name: '发布回复' }).click()
  await expect(page.getByText('已复核，结果一致。')).toBeVisible()
  await expect(page.getByLabel('回复正文')).toBeEmpty()
  await expect(page.getByRole('link', { name: '第 2 页' })).toBeVisible()
  await page.getByRole('link', { name: '第 2 页' }).click()
  await expect(page).toHaveURL(/replies=2/)
  await expect(page.getByText('第二页的回复')).toBeVisible()
  expect(commentPages).toContain('1')
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)
})

test('creates and edits a Team and an Agent without losing the team route', async ({
  page,
}) => {
  await mockAuth(page)
  const teamApi = await mockTeamApi(page)

  await page.goto('/teams')
  await signIn(page)
  await expect(page).toHaveURL('/teams')
  await expect(page.getByText('共 0 个团队')).toBeVisible()
  await page.getByRole('link', { name: '创建团队', exact: true }).click()
  await expect(page).toHaveURL('/teams/new')
  await page.getByLabel('团队名称').fill(' 发布小组 ')
  await page.getByLabel(/工作区/).fill('release')
  await page.getByLabel(/描述/).fill('复核发布流程')
  await page.getByRole('button', { name: '创建团队' }).click()
  await expect(page).toHaveURL('/teams/' + teamId)
  await expect(page.getByRole('heading', { name: '发布小组' })).toBeVisible()
  expect(teamApi.calls.teamUpdates).toHaveLength(0)

  await page.getByRole('button', { name: '编辑团队' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await dialog.getByLabel('团队名称').fill('发布团队')
  await dialog.getByLabel(/工作区/).fill('release/next')
  await dialog.getByRole('button', { name: '保存团队' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('heading', { name: '发布团队' })).toBeVisible()
  await expect(page.locator('.oc-team-card__facts').first()).toContainText(
    'release/next',
  )
  expect(teamApi.calls.teamUpdates).toEqual([
    {
      name: '发布团队',
      workspace: 'release/next',
      description: '复核发布流程',
    },
  ])

  await page.getByRole('link', { name: '新增智能体', exact: true }).click()
  await expect(page).toHaveURL(/\/teams\/team-1\/agents\/new$/)
  await page.getByLabel('显示名称').fill('发布智能体')
  await page.getByLabel(/^模型/).fill('custom')
  await choose(page, '推理强度', 'medium')
  await page.getByRole('button', { name: '创建智能体' }).click()
  await expect(page).toHaveURL('/teams/' + teamId + '/agents/' + agentId)
  await expect(page.getByRole('heading', { name: '发布智能体' })).toBeVisible()
  expect(teamApi.calls.agentCreates).toHaveLength(1)
  expect(teamApi.calls.agentCreates[0]).toMatchObject({
    name: '发布智能体',
    preferences: { model: 'custom', reasoningEffort: 'medium' },
  })

  await page.getByRole('button', { name: '编辑智能体' }).click()
  await page.getByLabel('显示名称').fill('复核智能体')
  await page.getByLabel(/^模型/).fill('')
  await choose(page, '推理强度', 'high')
  await page.getByLabel(/^首选语言/).fill('zh-CN')
  await choose(page, '回复详略', '均衡')
  await page.getByLabel(/^工作风格/).fill('先查证据。')
  await page.getByRole('button', { name: '保存智能体' }).click()
  await expect(page.getByRole('heading', { name: '复核智能体' })).toBeVisible()
  expect(teamApi.calls.agentUpdates).toEqual([
    {
      name: '复核智能体',
      description: '',
      preferences: {
        model: null,
        reasoningEffort: 'high',
        preferredLanguage: 'zh-CN',
        responseDetail: 2,
        workingStyle: '先查证据。',
      },
    },
  ])
  await page.reload()
  await expect(page.getByText('high', { exact: true })).toBeVisible()
  await expect(page.getByText('先查证据。')).toBeVisible()
  await expect(page.getByRole('heading', { name: '复核智能体' })).toBeVisible()
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)
})

test('sets and clears a leader, then removes the member with confirmation', async ({
  page,
}) => {
  await mockAuth(page)
  const teamApi = await mockTeamApi(page, {
    team: {
      id: teamId,
      name: '复核小组',
      description: '复核发布流程。',
      workspace: 'release',
      leaderAgentId: null,
    },
    agents: [
      {
        id: agentId,
        name: '发布复核',
        isEnabled: true,
        description: '复核发布清单。',
        preferences: { reasoningEffort: 'high' },
      },
    ],
  })

  await page.goto('/teams/' + teamId)
  await signIn(page)
  await expect(page).toHaveURL('/teams/' + teamId)
  await expect(page.getByRole('heading', { name: '复核小组' })).toBeVisible()
  await page.getByRole('button', { name: '设为队长' }).click()
  await expect(page.getByRole('button', { name: '卸任队长' })).toBeVisible()
  await page.getByRole('button', { name: '卸任队长' }).click()
  await expect(page.getByRole('button', { name: '设为队长' })).toBeVisible()
  await page.getByRole('button', { name: '设为队长' }).click()
  await expect(page.getByRole('button', { name: '卸任队长' })).toBeVisible()
  expect(teamApi.calls.leader).toEqual([agentId, null, agentId])

  await page.getByRole('link', { name: '编辑资料' }).click()
  await expect(page).toHaveURL('/teams/' + teamId + '/agents/' + agentId)
  await page.getByRole('button', { name: '移除成员' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: '取消' }).click()
  await expect(dialog).toBeHidden()
  expect(teamApi.calls.deletes).toBe(0)
  await page.getByRole('button', { name: '移除成员' }).click()
  await page.getByRole('button', { name: '确认移除' }).click()
  await expect(page).toHaveURL('/teams/' + teamId)
  await expect(page.getByText('成员已移除。')).toBeVisible()
  await expect(
    page.getByRole('heading', { name: '这个团队还没有智能体。' }),
  ).toBeVisible()
  await expect(page.getByText('待指定队长')).toBeVisible()
  expect(teamApi.calls.deletes).toBe(1)
  expect(teamApi.getTeam()?.leaderAgentId).toBeNull()
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)
})

test('agent credentials require confirmation, stay out of storage, copy, and can be revoked', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await mockAuth(page)
  const teamApi = await mockTeamApi(page, {
    team: {
      id: teamId,
      name: 'open-coppice 小组',
      description: '维护发布流程。',
      workspace: 'release',
      leaderAgentId: agentId,
    },
    agents: [
      {
        id: agentId,
        name: '知识助理',
        isEnabled: true,
        description: '查找资料，复核来源。',
        preferences: {
          model: 'custom',
          reasoningEffort: 'high',
          preferredLanguage: 'zh-CN',
          responseDetail: 2,
        },
      },
    ],
  })
  const agentUrl = '/teams/' + teamId + '/agents/' + agentId
  await page.goto(agentUrl)
  await signIn(page)
  await expect(page).toHaveURL(agentUrl)
  await expect(page.getByText('查找资料，复核来源。')).toBeVisible()
  await expect(page.getByRole('heading', { name: '智能体授权' })).toBeVisible()

  const recruit = page.getByRole('switch', {
    name: /允许队长招募成员/,
  })
  const scope = page.getByRole('switch', { name: /允许读取私人内容/ })
  await expect(recruit).not.toBeChecked()
  await expect(scope).not.toBeChecked()
  await page.locator('label.oc-switch', { hasText: '允许队长招募成员' }).click()
  await page.locator('label.oc-switch', { hasText: '允许读取私人内容' }).click()
  await choose(page, '有效期', '7 天')
  await expect(recruit).toBeChecked()
  await expect(scope).toBeChecked()

  await page.getByRole('button', { name: '签发凭证' }).click()
  let dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('签发后旧凭证立即失效')
  await dialog.getByRole('button', { name: '取消' }).click()
  await expect(dialog).toBeHidden()
  expect(teamApi.calls.issueBodies).toHaveLength(0)
  await page.getByRole('button', { name: '签发凭证' }).click()
  await page.getByRole('button', { name: '确认签发' }).click()
  await expect(page.getByLabel('新凭证')).toHaveValue(teamApi.secret)
  expect(teamApi.calls.issueBodies).toEqual([
    {
      lifetimeHours: 168,
      allowRecruitment: true,
      includePrivate: true,
    },
  ])
  expect(
    await page.evaluate(() =>
      JSON.stringify([sessionStorage, localStorage, location.href]),
    ),
  ).not.toContain(teamApi.secret)

  await page.getByRole('button', { name: '复制凭证' }).click()
  await expect(page.getByRole('button', { name: '已复制' })).toBeVisible()
  await expect(page.getByText('凭证已复制到剪贴板。')).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    teamApi.secret,
  )
  await page.getByRole('button', { name: '完成' }).click()
  await expect(page.getByLabel('新凭证')).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('heading', { name: '智能体授权' })).toBeVisible()
  await page.getByRole('button', { name: '撤销凭证' }).click()
  dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: '取消' }).click()
  await expect(dialog).toBeHidden()
  expect(teamApi.calls.revokes).toBe(0)
  await page.getByRole('button', { name: '撤销凭证' }).click()
  await page.getByRole('button', { name: '确认撤销' }).click()
  await expect(page.getByRole('heading', { name: '授权已撤销' })).toBeVisible()
  expect(teamApi.calls.revokes).toBe(1)
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)
})

test('an expired session can sign in again and retry the protected page', async ({
  page,
}) => {
  await mockAuth(page)
  let skillCalls = 0
  await page.route('**/api/skill?*', (route) => {
    skillCalls += 1
    if (skillCalls === 1) return route.fulfill({ status: 401 })
    return respond(route, [
      {
        id: 'skill-1',
        title: '复核版本',
        description: '执行复核流程。',
        defaultVersionNo: 1,
      },
    ])
  })
  await page.route('**/api/forum/topic?*', (route) =>
    respond(route, { content: [], totalItems: 0, totalPages: 0 }),
  )

  await page.goto('/skills')
  await signIn(page)
  await expect(page).toHaveURL('/skills')
  await expect(
    page.getByRole('alert').filter({ hasText: '登录状态已失效' }),
  ).toBeVisible()
  await page.getByRole('link', { name: '重新登录' }).click()
  await expect(page).toHaveURL(/\/login\?next=%2Fskills$/)
  await signIn(page)
  await expect(page.getByRole('link', { name: /复核版本/ })).toBeVisible()
  expect(skillCalls).toBeGreaterThanOrEqual(2)
})

test('direct Team detail returns after login and surfaces missing access', async ({
  page,
}) => {
  await mockAuth(page)
  await page.route('**/api/agent-team/team-missing', (route) =>
    route.fulfill({ status: 404 }),
  )
  await page.goto('/teams/team-missing')
  await signIn(page)
  await expect(page).toHaveURL('/teams/team-missing')
  await expect(
    page.getByRole('alert').filter({ hasText: '找不到此内容' }),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: '创建智能体' })).toHaveCount(0)
})

test('edits a team from its card in the team grid', async ({ page }) => {
  await mockAuth(page)
  const teamApi = await mockTeamApi(page, {
    team: {
      id: teamId,
      name: '复核小组',
      description: '复核发布流程。',
      workspace: 'release',
      leaderAgentId: null,
    },
  })
  await page.goto('/teams')
  await signIn(page)
  await expect(page).toHaveURL('/teams')
  await expect(page.getByRole('heading', { name: '复核小组' })).toBeVisible()
  await expect(page.getByText('共 1 个团队')).toBeVisible()
  await page.getByRole('button', { name: '编辑团队' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await dialog.getByLabel('团队名称').fill('发布小组')
  await dialog.getByRole('button', { name: '保存团队' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('heading', { name: '发布小组' })).toBeVisible()
  expect(teamApi.calls.teamUpdates).toEqual([
    {
      name: '发布小组',
      description: '复核发布流程。',
      workspace: 'release',
    },
  ])
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 })
    await expect(page.getByRole('heading', { name: '发布小组' })).toBeVisible()
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true)
  }
})

test('switches surfaces with the lab switch and can follow the system', async ({
  page,
}) => {
  await page.goto('/')
  const root = page.locator('html')
  await expect(root).toHaveAttribute('data-surface', 'understory')
  let controls = await themeControls(page)
  await controls.getByRole('button', { name: '林冠', exact: true }).click()
  await expect(root).toHaveAttribute('data-surface', 'canopy')
  controls = await themeControls(page)
  await controls.getByRole('button', { name: '林下', exact: true }).click()
  await expect(root).toHaveAttribute('data-surface', 'understory')
  controls = await themeControls(page)
  const system = controls.getByRole('button', {
    name: '跟随系统',
    exact: true,
  })
  await expect(system).toHaveAttribute('aria-pressed', 'false')
  await system.click()
  await expect(system).toHaveAttribute('aria-pressed', 'true')
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(root).toHaveAttribute('data-surface', 'understory')
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(root).toHaveAttribute('data-surface', 'canopy')
  await system.click()
  await expect(system).toHaveAttribute('aria-pressed', 'false')
  await expect(root).toHaveAttribute('data-surface', 'understory')
})
