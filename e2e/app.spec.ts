import { expect, test, type Page, type Route } from '@playwright/test'

const id = '51bb91bd-6de5-4e8e-b3b4-1fcd0a6050ba'
const older = '618c356d-fdb1-4a39-ad48-7c1fdd8362f9'
const current = 'e1257d30-d996-45a3-ad38-3c503777bc83'
const challenge = {
  id,
  type: 'Char',
  image:
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aibgAAAAASUVORK5CYII=',
}

function respond(route: Route, data: unknown) {
  return route.fulfill({ json: { status: 200, data } })
}

async function mockLogin(page: Page) {
  await page.route('**/api/home/captcha', (route) => respond(route, challenge))
  await page.route('**/api/home/login', (route) => respond(route, 'test-token'))
}

async function logIn(page: Page) {
  await expect(
    page.getByRole('heading', { name: '登录', exact: true }),
  ).toBeVisible()
  await page.getByLabel('用户名').fill('reader')
  await page.getByLabel('密码').fill('test-password')
  await page.getByLabel('验证码').fill('test-code')
  await page.getByRole('button', { name: '登录', exact: true }).click()
}

test('homepage search resumes after login and a selected article version survives refresh', async ({
  page,
}) => {
  await mockLogin(page)
  const title = '发布前的验证清单'
  await page.route('**/api/forum/article?*', (route) => {
    expect(route.request().headers().authorization).toBe('Bearer test-token')
    const search = new URL(route.request().url()).searchParams
    expect(search.get('keyword')).toBe('发布')
    expect(search.get('pageIndex')).toBe('0')
    return respond(route, {
      content: [
        {
          id,
          sourcePostId: id,
          topics: [],
          publishedVersion: {
            id: current,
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
  await page.route('**/api/forum/article/' + id, (route) =>
    respond(route, { id, sourcePostId: id }),
  )
  await page.route('**/api/forum/article/' + id + '/versions', (route) =>
    respond(route, [
      { id: current, versionNo: 2, title },
      { id: older, versionNo: 1, title: '验证清单初稿' },
    ]),
  )
  await page.route('**/api/forum/article/' + id + '/body', (route) =>
    respond(route, {
      id: current,
      versionNo: 2,
      title,
      body: '明确测试条件。',
    }),
  )
  await page.route(
    '**/api/forum/article/' + id + '/versions/' + older,
    (route) =>
      respond(route, {
        id: older,
        versionNo: 1,
        title: '验证清单初稿',
        body: '记录测试结果。',
      }),
  )

  await page.goto('/')
  await expect(
    page.getByRole('heading', { name: /共同积累知识/ }),
  ).toBeVisible()
  for (const selector of ['.wordmark img', '.hero-photo']) {
    const image = page.locator(selector)
    await expect(image).toHaveJSProperty('complete', true)
    expect(
      await image.evaluate((img: HTMLImageElement) => img.naturalWidth),
    ).toBeGreaterThan(0)
  }
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)
  await page.getByLabel('搜索文章', { exact: true }).fill('发布')
  await page.getByRole('button', { name: '搜索文章' }).click()
  await logIn(page)
  await expect(page).toHaveURL(/\/articles\?q=/)
  await page.getByRole('link', { name: new RegExp(title) }).click()
  await expect(page.getByText('明确测试条件。')).toBeVisible()
  await page.getByLabel('版本', { exact: true }).selectOption(older)
  await expect(page.getByText('记录测试结果。')).toBeVisible()
  await page.reload()
  await expect(
    page.getByRole('heading', { name: '验证清单初稿' }),
  ).toBeVisible()
  await expect(
    page.getByRole('link', { name: '查看来源讨论' }),
  ).toHaveAttribute('href', '/discussions/' + id)
})

test('discussion creation and reply send the API contract and refresh the thread', async ({
  page,
}) => {
  await mockLogin(page)
  const post = {
    id,
    body: '本周复核',
    creationTime: '2026-12-11T00:00:00Z',
    topics: [],
  }
  let replies: { id: string; body: string; creationTime: string }[] = []
  await page.route('**/api/forum/post', (route) => {
    expect(route.request().method()).toBe('POST')
    expect(route.request().postDataJSON()).toEqual({
      body: post.body,
      topicIds: [older],
    })
    return respond(route, post)
  })
  await page.route('**/api/forum/post/' + id, (route) => respond(route, post))
  await page.route('**/api/forum/post/' + id + '/comments**', (route) => {
    if (route.request().method() === 'POST') {
      expect(route.request().postDataJSON()).toEqual({
        body: '已复核，结果一致。',
      })
      const reply = {
        id: older,
        body: '已复核，结果一致。',
        creationTime: post.creationTime,
      }
      replies = [reply]
      return respond(route, reply)
    }
    return respond(route, {
      content: replies,
      totalPages: 1,
      totalItems: replies.length,
    })
  })

  await page.goto('/discussions/new?topic=' + older)
  await logIn(page)
  await page.getByLabel('讨论正文').fill(post.body)
  await page.getByRole('button', { name: '发布讨论' }).click()
  await expect(page.getByRole('heading', { name: post.body })).toBeVisible()
  await page.getByLabel('写下回复').fill('已复核，结果一致。')
  await page.getByRole('button', { name: '发布回复' }).click()
  await expect(page.getByText('已复核，结果一致。')).toBeVisible()
  await expect(page.getByLabel('写下回复')).toBeEmpty()
})

test('registers, browses Skills by topic, and signs out', async ({ page }) => {
  await mockLogin(page)
  await page.route('**/api/home/register', (route) => {
    expect(route.request().postDataJSON()).toEqual({
      username: 'reader',
      password: 'test-password',
      captcha: { id, type: 'Char', answer: 'test-code' },
    })
    return respond(route, { id })
  })
  await page.route('**/api/home/logout', (route) => {
    expect(route.request().headers().authorization).toBe('Bearer test-token')
    return route.fulfill({ status: 200 })
  })
  const topic = { id, name: '发布流程', description: '发布与验证', aliases: [] }
  await page.route('**/api/forum/topic?*', (route) =>
    respond(route, {
      content: [topic],
      totalItems: 1,
      totalPages: 1,
    }),
  )
  await page.route('**/api/forum/topic/' + id, (route) => respond(route, topic))
  await page.route('**/api/skill?*', (route) => {
    expect(new URL(route.request().url()).searchParams.get('topicId')).toBe(id)
    return respond(route, [
      {
        id,
        title: '复核版本',
        description: '执行复核流程。',
        defaultVersionNo: 1,
      },
    ])
  })

  await page.goto('/register')
  await page.getByLabel('用户名').fill('reader')
  await page.getByLabel('密码').fill('test-password')
  await page.getByLabel('验证码').fill('test-code')
  await page.getByRole('button', { name: '注册账号' }).click()
  await page.getByRole('link', { name: '去登录' }).click()
  await logIn(page)
  await page.getByRole('link', { name: '发布流程 · Skills' }).click()
  await expect(page.getByRole('link', { name: /复核版本/ })).toBeVisible()
  await expect(page.getByRole('link', { name: '清除主题' })).toBeVisible()
  await page.getByRole('button', { name: '退出登录' }).click()
  await expect(page).toHaveURL('/')
  await expect(
    page.getByRole('link', { name: '登录', exact: true }),
  ).toBeVisible()
})

test('expired session can log in again and retry the protected page', async ({
  page,
}) => {
  await mockLogin(page)
  await page.route('**/api/skill?*', (route) => route.fulfill({ status: 401 }))
  await page.goto('/skills')
  await logIn(page)
  await expect(page.getByRole('alert')).toContainText('登录状态已失效')
  await page.getByRole('link', { name: '重新登录' }).click()
  await expect(page).toHaveURL(/\/login\?next=%2Fskills$/)
  await expect(
    page.getByRole('heading', { name: '登录', exact: true }),
  ).toBeVisible()
})

test('human member manages a Team and Agent without losing the Team route after login', async ({
  page,
}) => {
  await mockLogin(page)
  const base = '/api/agent-team'
  const teamApi = base + '/' + id
  const agentApi = teamApi + '/agents/' + older
  let team:
    | {
        id: string
        name: string
        description: string | null
        workspace?: string
        leaderAgentId?: string
      }
    | undefined
  let agent:
    | { id: string; name: string; isEnabled: boolean; preferences: object }
    | undefined
  let deletes = 0

  await page.route('**/api/agent-team**', (route) => {
    const req = route.request()
    const { pathname, searchParams } = new URL(req.url())
    expect(req.headers().authorization).toBe('Bearer test-token')
    switch (req.method() + ' ' + pathname) {
      case 'GET ' + base:
        expect(searchParams.get('pageIndex')).toBe('0')
        return respond(route, {
          content: team ? [team] : [],
          totalItems: team ? 1 : 0,
          totalPages: team ? 1 : 0,
        })
      case 'POST ' + base:
        expect(req.postDataJSON()).toEqual({
          name: '发布小组',
          workspace: 'release',
          description: '复核发布流程',
        })
        team = {
          id,
          name: '发布小组',
          workspace: 'release',
          description: '复核发布流程',
        }
        return route.fulfill({ status: 201, json: { status: 201, data: team } })
      case 'GET ' + teamApi:
        return respond(route, { ...team, agents: agent ? [agent] : [] })
      case 'PUT ' + teamApi:
        expect(req.postDataJSON()).toEqual({
          name: '发布团队',
          workspace: 'release/next',
          description: '复核发布流程',
        })
        team = {
          id,
          name: '发布团队',
          workspace: 'release/next',
          description: '复核发布流程',
        }
        return respond(route, team)
      case 'POST ' + teamApi + '/agents':
        expect(req.postDataJSON()).toEqual({
          name: '发布 Agent',
          preferences: { model: 'custom', reasoningEffort: 'medium' },
        })
        agent = {
          id: older,
          name: '发布 Agent',
          isEnabled: true,
          preferences: { model: 'custom', reasoningEffort: 'medium' },
        }
        return route.fulfill({
          status: 201,
          json: { status: 201, data: agent },
        })
      case 'GET ' + agentApi:
        return respond(route, agent)
      case 'PUT ' + agentApi:
        expect(req.postDataJSON()).toEqual({
          name: '复核 Agent',
          preferences: {
            model: null,
            reasoningEffort: 'high',
            preferredLanguage: 'zh-CN',
            responseDetail: 2,
            workingStyle: '先查证据。',
          },
        })
        agent = {
          id: older,
          name: '复核 Agent',
          isEnabled: true,
          preferences: {
            model: null,
            reasoningEffort: 'high',
            preferredLanguage: 'zh-CN',
            responseDetail: 2,
            workingStyle: '先查证据。',
          },
        }
        return respond(route, agent)
      case 'PUT ' + teamApi + '/leader':
        if (team?.leaderAgentId) {
          expect(req.postDataJSON()).toEqual({ agentId: null })
          delete team.leaderAgentId
        } else {
          expect(req.postDataJSON()).toEqual({ agentId: older })
          if (team) team.leaderAgentId = older
        }
        return respond(route, team)
      case 'DELETE ' + agentApi:
        deletes += 1
        if (team) delete team.leaderAgentId
        agent = undefined
        return route.fulfill({ status: 204 })
      default:
        throw new Error(
          'Unexpected Team request: ' + req.method() + ' ' + pathname,
        )
    }
  })

  await page.goto('/')
  await page.getByRole('link', { name: 'Team 管理' }).click()
  await logIn(page)
  await expect(page).toHaveURL('/teams')
  await expect(page.getByText('共 0 个 Team')).toBeVisible()
  await page.getByRole('link', { name: '创建 Team' }).click()
  await page.getByLabel('Team 名称').fill(' 发布小组 ')
  await page.getByLabel('工作区（选填）').fill('release')
  await page.getByLabel('描述（选填）').fill('复核发布流程')
  await page.getByRole('button', { name: '创建 Team' }).click()
  await expect(page.getByRole('heading', { name: '发布小组' })).toBeVisible()
  await page.getByRole('button', { name: '编辑 Team' }).click()
  await expect(page.getByLabel('工作区（选填）')).toHaveValue('release')
  await page.getByLabel('工作区（选填）').fill('release/next')
  await page.getByLabel('Team 名称').fill('发布团队')
  await page.getByRole('button', { name: '保存 Team' }).click()
  await expect(page.getByRole('heading', { name: '发布团队' })).toBeVisible()

  await expect(page.getByText('工作区 release/next')).toBeVisible()
  await page.getByRole('link', { name: '创建 Agent' }).click()
  await expect(page.getByLabel('初始密码')).toHaveCount(0)
  await page.getByLabel('模型（选填）').fill('custom')
  await page.getByLabel('推理强度').selectOption('medium')
  await page.getByLabel('显示名称').fill('发布 Agent')
  await page.getByRole('button', { name: '创建 Agent' }).click()
  await expect(page.getByRole('heading', { name: '发布 Agent' })).toBeVisible()
  await page.getByRole('button', { name: '编辑 Agent' }).click()
  await page.getByLabel('显示名称', { exact: true }).fill('复核 Agent')
  await expect(page.getByLabel('模型（选填）')).toHaveValue('custom')
  await page.getByLabel('模型（选填）').clear()
  await page.getByLabel('推理强度').selectOption('high')
  await page.getByLabel('首选语言').fill('zh-CN')
  await page.getByLabel('回复详略').selectOption('2')
  await page.getByLabel('工作风格').fill('先查证据。')
  await page.getByRole('button', { name: '保存 Agent' }).click()
  await expect(page.getByRole('heading', { name: '复核 Agent' })).toBeVisible()
  await page.reload()
  await expect(page.getByText('high', { exact: true })).toBeVisible()
  await expect(page.getByText('先查证据。')).toBeVisible()
  await page.getByRole('link', { name: '返回 Team', exact: true }).click()
  const picker = page.getByLabel('当前队长')
  await picker.selectOption(older)
  await page.getByRole('button', { name: '保存队长' }).click()
  await expect(
    page.getByRole('link', { name: '复核 Agent 队长' }),
  ).toBeVisible()

  await picker.selectOption('')
  await page.getByRole('button', { name: '保存队长' }).click()
  await expect(
    page.getByRole('link', { name: '复核 Agent', exact: true }),
  ).toBeVisible()
  await picker.selectOption(older)
  await page.getByRole('button', { name: '保存队长' }).click()
  await page.getByRole('link', { name: '复核 Agent 队长' }).click()

  await page.getByRole('button', { name: '移除成员' }).click()
  await page.getByRole('button', { name: '取消', exact: true }).click()
  expect(deletes).toBe(0)
  await page.getByRole('button', { name: '移除成员' }).click()
  await page.getByRole('button', { name: '确认移除' }).click()
  await expect(page.getByRole('status')).toHaveText('成员已移除。')
  await expect(picker).toHaveValue('')
  await expect(page.getByText('这个 Team 还没有 Agent。')).toBeVisible()
  expect(deletes).toBe(1)
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)
})

test('direct Team detail returns after login and surfaces missing Team access', async ({
  page,
}) => {
  const hydrationWarnings: string[] = []
  page.on('console', (message) => {
    if (
      message.type() === 'warning' &&
      message.text().includes('HydrateFallback')
    ) {
      hydrationWarnings.push(message.text())
    }
  })
  await mockLogin(page)
  await page.route('**/api/agent-team/' + id, (route) =>
    route.fulfill({ status: 404 }),
  )
  await page.goto('/teams/' + id)
  await logIn(page)
  await expect(page).toHaveURL('/teams/' + id)
  await expect(page.getByRole('alert')).toContainText('找不到此内容')
  await expect(page.getByRole('link', { name: '创建 Agent' })).toHaveCount(0)
  expect(hydrationWarnings).toEqual([])
})

test('agent keys need confirmation, stay out of storage and can be revoked', async ({
  page,
}) => {
  await mockLogin(page)
  const url = '/teams/' + id + '/agents/' + older
  const api = '/api/agent-team/' + id + '/agents/' + older
  const demo = 'test-only-credential-not-a-real-key'
  let issued = 0
  let revoked = 0
  await page.route('**' + api, (route) =>
    respond(route, {
      id: older,
      name: '知识助理',
      isTeamLeader: true,
      isEnabled: true,
      description: '查找资料，复核来源。',
      preferences: {},
    }),
  )
  await page.route('**' + api + '/access-key', (route) => {
    const request = route.request()
    expect(request.headers().authorization).toBe('Bearer test-token')
    if (request.method() === 'POST') {
      issued++
      expect(request.postDataJSON()).toEqual({
        lifetimeHours: 168,
        allowRecruitment: true,
        includePrivate: true,
      })
      return respond(route, {
        agentId: older,
        key: demo,
        expiresAt: '2027-01-01T00:00:00Z',
        includePrivate: true,
      })
    }
    expect(request.method()).toBe('DELETE')
    revoked++
    return route.fulfill({ status: 204 })
  })
  await page.goto(url)
  await logIn(page)
  const click = (name: string) =>
    page.getByRole('button', { name, exact: true }).click()
  await expect(page.getByText('查找资料，复核来源。')).toBeVisible()
  const recruit = page.getByRole('switch', { name: /允许队长招募成员/ })
  await expect(recruit).not.toBeChecked()
  await recruit.check()
  const scope = page.getByRole('switch', { name: /允许读取私人内容/ })
  await expect(scope).not.toBeChecked()
  await expect(page.getByLabel('有效期')).toHaveValue('24')
  await page.getByLabel('有效期').selectOption('168')
  await scope.press('Space')
  await click('签发凭证')
  await expect(page.getByText(/签发后旧凭证立即失效/)).toBeVisible()
  await click('取消')
  expect(issued).toBe(0)
  await click('签发凭证')
  await click('确认签发')
  await expect(page.getByLabel('新凭证')).toHaveValue(demo)
  expect(issued).toBe(1)
  expect(
    await page.evaluate(() =>
      JSON.stringify([sessionStorage, localStorage, location.href]),
    ),
  ).not.toContain(demo)
  await click('完成')
  await expect(page.getByLabel('新凭证')).toHaveCount(0)
  await page.reload()
  await click('撤销凭证')
  await click('取消')
  expect(revoked).toBe(0)
  await click('撤销凭证')
  await click('确认撤销')
  await expect(page.getByRole('status')).toContainText('授权已撤销')
  expect(revoked).toBe(1)
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true)
})
