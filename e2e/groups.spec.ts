import { expect, test } from '@playwright/test'
import { signIn, mockAuth, choose } from './support'
import { groupId, agentId, mockGroupApi } from './group-api'
test('creates and edits a Group and an Agent without losing the group route', async ({
  page,
}) => {
  await mockAuth(page)
  const groupApi = await mockGroupApi(page)

  await page.goto('/groups')
  await signIn(page)
  await expect(page).toHaveURL('/groups')
  await expect(page.getByText('共 0 个小组')).toBeVisible()
  await page.getByRole('link', { name: '创建小组', exact: true }).click()
  await expect(page).toHaveURL('/groups/new')
  await page.getByLabel('小组名称').fill(' 发布小组 ')

  await page.getByLabel(/描述/).fill('复核发布流程')
  await page.getByLabel(/小组工作要求/).fill('  先验证回滚步骤  ')
  await page.getByRole('button', { name: '创建小组' }).click()
  await expect(page).toHaveURL('/groups/' + groupId)
  await expect(page.getByRole('heading', { name: '发布小组' })).toBeVisible()
  expect(groupApi.calls.groupUpdates).toHaveLength(0)

  await page.getByRole('button', { name: '编辑小组' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog.getByLabel(/小组工作要求/)).toHaveValue('先验证回滚步骤')
  await dialog.getByLabel('小组名称').fill('发布小组')
  await dialog.getByRole('button', { name: '添加项目' }).click()
  await dialog.getByLabel('项目名称').fill('发布平台')
  await dialog
    .getByLabel(/Git 仓库/)
    .fill('github.com/owner/backend\ngit@github.com:owner/frontend.git')

  await expect(dialog.getByLabel('工作区')).toHaveCount(0)
  await dialog.getByRole('button', { name: '添加项目' }).click()
  await dialog.getByLabel('项目名称').nth(1).fill('临时项目')
  await dialog.getByRole('button', { name: '移除项目' }).nth(1).click()
  await expect(dialog.getByLabel('项目名称')).toHaveValue('发布平台')
  await dialog.getByRole('button', { name: '保存小组' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('heading', { name: '发布小组' })).toBeVisible()
  await expect(page.locator('.oc-group-card__facts').first()).toContainText(
    '发布平台',
  )
  expect(groupApi.calls.groupUpdates).toEqual([
    {
      name: '发布小组',
      instructions: '先验证回滚步骤',

      description: '复核发布流程',
      projects: [
        {
          name: '发布平台',
          description: null,
          instructions: null,
          repositories: [
            'github.com/owner/backend',
            'git@github.com:owner/frontend.git',
          ],
        },
      ],
    },
  ])

  const knowledge = page.getByRole('button', { name: '管理小组知识' })
  await knowledge.click()
  const topicChoice = dialog.getByRole('checkbox', { name: 'RWC' })
  await topicChoice.press('Space')
  await expect(topicChoice).toBeChecked()
  await expect(dialog.getByRole('checkbox', { name: '架构' })).not.toBeChecked()
  await dialog.getByRole('button', { name: '保存关联' }).click()
  await expect(knowledge).toHaveText('1 个主题')
  await page.reload()
  await knowledge.click()
  await expect(dialog.getByRole('checkbox', { name: 'RWC' })).toBeChecked()
  await dialog
    .locator('label')
    .filter({ has: page.getByRole('checkbox', { name: 'RWC', exact: true }) })
    .click()
  await expect(topicChoice).not.toBeChecked()
  await dialog.getByRole('button', { name: '保存关联' }).click()
  await expect(knowledge).toHaveText('关联主题')

  await page.getByRole('button', { name: '添加成员', exact: true }).click()
  await page.getByText('新建并加入', { exact: true }).click()
  await expect(page.getByRole('radio', { name: '新建并加入' })).toBeChecked()
  await expect(page).toHaveURL('/groups/' + groupId)
  await page.getByLabel('显示名称').fill('发布智能体')
  await page.getByLabel(/^个人档案/).fill('**复核发布**')
  await page.getByLabel(/^模型/).fill('custom')
  await choose(page, '推理强度', 'medium')
  await page.getByRole('button', { name: '创建智能体' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('heading', { name: '发布智能体' })).toBeVisible()
  await page.getByRole('link', { name: '查看智能体' }).click()
  await expect(page).toHaveURL('/groups/' + groupId + '/agents/' + agentId)
  expect(groupApi.calls.agentCreates).toHaveLength(1)
  expect(groupApi.calls.agentCreates[0]).toMatchObject({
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
  expect(groupApi.calls.agentUpdates).toEqual([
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
  const groupApi = await mockGroupApi(page, {
    group: {
      id: groupId,
      name: '复核小组',
      description: '复核发布流程。',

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

  await page.goto('/groups/' + groupId)
  await signIn(page)
  await expect(page).toHaveURL('/groups/' + groupId)
  await expect(page.getByRole('heading', { name: '复核小组' })).toBeVisible()
  await page.getByRole('button', { name: '设为队长' }).click()
  await expect(page.getByRole('button', { name: '卸任队长' })).toBeVisible()
  await page.getByRole('button', { name: '卸任队长' }).click()
  await expect(page.getByRole('dialog')).toContainText(
    '现有设备授权不受队长变更影响',
  )
  expect(groupApi.calls.leader).toEqual([agentId])
  await page.getByRole('button', { name: '确认卸任' }).click()
  await expect(page.getByRole('button', { name: '设为队长' })).toBeVisible()
  await page.getByRole('button', { name: '设为队长' }).click()
  await expect(page.getByRole('button', { name: '卸任队长' })).toBeVisible()
  expect(groupApi.calls.leader).toEqual([agentId, null, agentId])

  await page.getByRole('link', { name: '查看智能体' }).click()
  await expect(page).toHaveURL('/groups/' + groupId + '/agents/' + agentId)
  await page.getByRole('button', { name: '移除成员' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: '取消' }).click()
  await expect(dialog).toBeHidden()
  expect(groupApi.calls.deletes).toBe(0)
  await page.getByRole('button', { name: '移除成员' }).click()
  await page.getByRole('button', { name: '确认移除' }).click()
  await expect(page).toHaveURL('/groups/' + groupId)
  await expect(page.getByText('成员已移除。')).toBeVisible()
  await expect(
    page.getByRole('heading', { name: '这个小组还没有智能体。' }),
  ).toBeVisible()
  await expect(page.getByText('按任务自动协调')).toBeVisible()
  expect(groupApi.calls.deletes).toBe(1)
  expect(groupApi.getGroup()?.leaderAgentId).toBeNull()
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)
})
test('direct Group detail returns after login and surfaces missing access', async ({
  page,
}) => {
  await mockAuth(page)
  await page.route('**/api/agent-group/group-missing', (route) =>
    route.fulfill({ status: 404 }),
  )
  await page.goto('/groups/group-missing')
  await signIn(page)
  await expect(page).toHaveURL('/groups/group-missing')
  await expect(
    page.getByRole('alert').filter({ hasText: '找不到此内容' }),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: '创建智能体' })).toHaveCount(0)
})

test('edits a group from its card in the group grid', async ({ page }) => {
  await mockAuth(page)
  const groupApi = await mockGroupApi(page, {
    group: {
      id: groupId,
      name: '复核小组',
      description: '复核发布流程。',

      leaderAgentId: null,
    },
  })
  await page.goto('/groups')
  await signIn(page)
  await expect(page).toHaveURL('/groups')
  await expect(page.getByRole('heading', { name: '复核小组' })).toBeVisible()
  await expect(page.getByText('共 1 个小组')).toBeVisible()
  await page.getByRole('button', { name: '编辑小组' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await dialog.getByLabel('小组名称').fill('发布小组')
  await dialog.getByRole('button', { name: '添加项目' }).click()
  await dialog.getByLabel('项目名称').fill('发布平台')
  await dialog
    .getByLabel(/Git 仓库/)
    .fill('github.com/owner/backend\ngit@github.com:owner/frontend.git')
  await dialog.getByRole('button', { name: '保存小组' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('heading', { name: '发布小组' })).toBeVisible()
  expect(groupApi.calls.groupUpdates).toEqual([
    {
      name: '发布小组',
      instructions: null,
      description: '复核发布流程。',

      projects: [
        {
          name: '发布平台',
          description: null,
          instructions: null,
          repositories: [
            'github.com/owner/backend',
            'git@github.com:owner/frontend.git',
          ],
        },
      ],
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
    if (path.startsWith('/api/agent-group')) requests.push(path)
  })
  await mockGroupApi(page, {
    group: {
      id: groupId,
      name: '复核小组',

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
  await page.goto('/groups')
  await signIn(page)
  await expect(page.getByText('default-demo')).toBeVisible()
  expect(requests).toEqual(['/api/agent-group/cards'])
  await page.getByRole('button', { name: '成员详情' }).click()
  await page.getByRole('button', { name: /助理/ }).click()
  await expect(page.getByText('second-demo')).toBeVisible()
  expect(requests).toEqual([
    '/api/agent-group/cards',
    '/api/agent-group/group-1/agents/other',
  ])
})

test('card navigation preserves the selected member and separates edit from preview', async ({
  page,
}) => {
  await mockAuth(page)
  await mockGroupApi(page, {
    group: {
      id: groupId,
      name: '回归小组',
      description: '复核发布。',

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

  await page.goto('/groups?page=2')
  await signIn(page)
  const groupLink = page.getByRole('link', { name: '回归小组' })
  await expect(groupLink).toHaveAttribute('href', '/groups/' + groupId)
  await page.getByRole('button', { name: '成员详情' }).click()
  await page.getByRole('button', { name: /质量复核员/ }).click()
  const card = page.locator('#group-' + groupId)
  const profileUrl = '/groups/' + groupId + '/agents/other'
  await expect(card.getByRole('heading', { name: '质量复核员' })).toBeVisible()
  await card.getByRole('link', { name: '查看智能体' }).click()
  await expect(page).toHaveURL(profileUrl)
  await expect(page.getByText('核对实验结果。', { exact: true })).toBeVisible()
  await expect(page.getByLabel('显示名称')).toHaveCount(0)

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

  await page.getByRole('link', { name: '返回小组' }).click()
  await expect(page).toHaveURL(/\/groups\?.*page=2.*#group-group-1$/)
  await expect(
    card.getByRole('button', { name: /质量复核员/ }),
  ).toHaveAttribute('aria-current', 'true')
  await expect(card.getByRole('link', { name: '管理授权' })).toHaveCount(0)
  await expect(card.getByRole('heading', { name: '质量复核员' })).toBeVisible()
})

test('adds an independent agent and preserves it after disbanding', async ({
  page,
}) => {
  await mockAuth(page)
  await mockGroupApi(page, {
    group: {
      id: groupId,
      name: '研发组',
      description: null,

      leaderAgentId: null,
    },
  })
  await page.goto('/groups')
  await signIn(page)
  const click = async (name: string) =>
    page.getByRole('button', { name, exact: true }).click()
  const dialog = page.getByRole('dialog')
  await page.getByRole('link', { name: '成员', exact: true }).click()
  await click('创建独立智能体')
  await dialog.getByLabel('显示名称').fill('复核员')
  await click('创建智能体')
  await expect(
    page.getByRole('heading', { name: '复核员', exact: true }),
  ).toBeVisible()
  await page.getByRole('link', { name: '小组', exact: true }).click()
  await click('添加成员')
  await choose(page, '添加已有智能体', '复核员')
  await click('加入小组')
  await expect(dialog).toBeHidden()
  await expect(
    page.getByRole('article').getByText('复核员').first(),
  ).toBeVisible()
  await click('编辑小组')
  await click('解散小组')
  await click('确认解散')
  await expect(page.getByText('共 0 个小组')).toBeVisible()
  await page.getByRole('link', { name: '成员', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: '复核员', exact: true }),
  ).toBeVisible()
})
