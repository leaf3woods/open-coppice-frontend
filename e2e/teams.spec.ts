import { expect, test } from '@playwright/test'
import { signIn, mockAuth, choose } from './support'
import { teamId, agentId, mockTeamApi } from './team-api'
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
  await page.getByLabel(/团队工作要求/).fill('  先验证回滚步骤  ')
  await page.getByRole('button', { name: '创建团队' }).click()
  await expect(page).toHaveURL('/teams/' + teamId)
  await expect(page.getByRole('heading', { name: '发布小组' })).toBeVisible()
  expect(teamApi.calls.teamUpdates).toHaveLength(0)

  await page.getByRole('button', { name: '编辑团队' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog.getByLabel(/团队工作要求/)).toHaveValue('先验证回滚步骤')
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
      instructions: '先验证回滚步骤',
      workspace: 'release/next',
      description: '复核发布流程',
    },
  ])

  const knowledge = page.getByRole('button', { name: '管理团队知识' })
  await knowledge.click()
  await dialog.getByRole('checkbox', { name: 'RWC' }).check()
  await expect(dialog.getByRole('checkbox', { name: '架构' })).not.toBeChecked()
  await dialog.getByRole('button', { name: '保存关联' }).click()
  await expect(knowledge).toHaveText('1 个主题')
  await page.reload()
  await knowledge.click()
  await expect(dialog.getByRole('checkbox', { name: 'RWC' })).toBeChecked()
  await dialog.getByRole('checkbox', { name: 'RWC' }).uncheck()
  await dialog.getByRole('button', { name: '保存关联' }).click()
  await expect(knowledge).toHaveText('关联主题')

  await page.getByRole('link', { name: '新增智能体', exact: true }).click()
  await expect(page).toHaveURL(/\/teams\/team-1\/agents\/new$/)
  await page.getByLabel('显示名称').fill('发布智能体')
  await page.getByLabel(/^个人档案/).fill('**复核发布**')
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

  await page.getByRole('link', { name: '编辑资料' }).click()
  await expect(page).toHaveURL(/\/agents\/agent-1\/edit$/)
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
      profile: '**复核发布**',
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
  await page.getByRole('button', { name: '预览提示词' }).click()
  await expect(dialog).toContainText('先验证回滚步骤')
  await expect(dialog).toContainText('# Agent 角色')
  await dialog.getByRole('button', { name: '关闭提示词预览' }).click()
  await expect(dialog).toBeHidden()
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
        profile: '复核发布清单。',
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
  await expect(page.getByRole('dialog')).toContainText('现有凭证将立即失效')
  expect(teamApi.calls.leader).toEqual([agentId])
  await page.getByRole('button', { name: '确认卸任' }).click()
  await expect(page.getByRole('button', { name: '设为队长' })).toBeVisible()
  await page.getByRole('button', { name: '设为队长' }).click()
  await expect(page.getByRole('button', { name: '卸任队长' })).toBeVisible()
  expect(teamApi.calls.leader).toEqual([agentId, null, agentId])

  await page.getByRole('link', { name: '查看智能体' }).click()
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
      instructions: null,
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

test('loads a populated grid in one request and fetches only newly selected members', async ({
  page,
}) => {
  await mockAuth(page)
  const requests: string[] = []
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname
    if (path.startsWith('/api/agent-team')) requests.push(path)
  })
  await mockTeamApi(page, {
    team: {
      id: teamId,
      name: '复核小组',
      workspace: 'release',
      description: null,
      leaderAgentId: agentId,
    },
    agents: [
      {
        id: agentId,
        name: '组长',
        profile: '复核',
        isEnabled: true,
        preferences: { model: 'default-demo' },
      },
      {
        id: 'other',
        name: '助理',
        profile: '整理',
        isEnabled: true,
        preferences: { model: 'second-demo' },
      },
    ],
  })
  await page.goto('/teams')
  await signIn(page)
  await expect(page.getByText('default-demo')).toBeVisible()
  expect(requests).toEqual(['/api/agent-team/cards'])
  await page.getByRole('button', { name: '成员详情' }).click()
  await page.getByRole('button', { name: /助理/ }).click()
  await expect(page.getByText('second-demo')).toBeVisible()
  expect(requests).toEqual([
    '/api/agent-team/cards',
    '/api/agent-team/team-1/agents/other',
  ])
})

test('card navigation preserves the selected member and separates edit, preview, and access', async ({
  page,
}) => {
  await mockAuth(page)
  await mockTeamApi(page, {
    team: {
      id: teamId,
      name: '回归小组',
      description: '复核发布。',
      workspace: null,
      leaderAgentId: agentId,
    },
    agents: [
      {
        id: agentId,
        name: '发布组长',
        profile: '确定发布范围。',
        isEnabled: true,
        preferences: {},
      },
      {
        id: 'other',
        name: '质量复核员',
        profile: '核对实验结果。',
        isEnabled: true,
        preferences: {},
      },
    ],
  })

  await page.goto('/teams?page=2')
  await signIn(page)
  const teamLink = page.getByRole('link', { name: '回归小组' })
  await expect(teamLink).toHaveAttribute('href', '/teams/' + teamId)
  await page.getByRole('button', { name: '成员详情' }).click()
  await page.getByRole('button', { name: /质量复核员/ }).click()
  const card = page.locator('#team-' + teamId)
  const profileUrl = '/teams/' + teamId + '/agents/other'
  await expect(card.getByRole('heading', { name: '质量复核员' })).toBeVisible()
  await card.getByRole('link', { name: '查看智能体' }).click()
  await expect(page).toHaveURL(profileUrl)
  await expect(page.getByText('核对实验结果。', { exact: true })).toBeVisible()
  await expect(page.getByLabel('显示名称')).toHaveCount(0)
  await expect(page.getByRole('button', { name: '签发凭证' })).toHaveCount(0)

  await page.getByRole('link', { name: '编辑资料' }).click()
  await expect(page).toHaveURL(profileUrl + '/edit')
  await expect(page.getByLabel('显示名称')).toHaveValue('质量复核员')
  await expect(page.getByRole('button', { name: '预览提示词' })).toHaveCount(0)
  await page.getByRole('button', { name: '取消', exact: true }).click()
  await expect(page).toHaveURL(profileUrl)
  const preview = page.getByRole('button', { name: '预览提示词' })
  await preview.click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page).toHaveURL(profileUrl)

  await page.getByRole('link', { name: '返回团队' }).click()
  await expect(page).toHaveURL(/\/teams\?.*page=2.*#team-team-1$/)
  await expect(
    card.getByRole('button', { name: /质量复核员/ }),
  ).toHaveAttribute('aria-current', 'true')
  await card.getByRole('link', { name: '管理授权' }).click()
  await expect(page).toHaveURL(profileUrl + '/access')
  await expect(
    page.getByRole('heading', { name: '智能体授权', exact: true }),
  ).toBeVisible()
  await expect(page.getByLabel('显示名称')).toHaveCount(0)
  await expect(page.getByRole('link', { name: '编辑资料' })).toHaveCount(0)
  await page.getByRole('link', { name: '返回团队' }).click()
  await expect(card.getByRole('heading', { name: '质量复核员' })).toBeVisible()
})
