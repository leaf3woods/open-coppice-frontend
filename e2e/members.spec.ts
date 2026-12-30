import { expect, test } from '@playwright/test'
import { mockAuth, respond, signIn } from './support'

test('recruits the candidate from the same vertical badge directory', async ({
  page,
}) => {
  await mockAuth(page)
  let recruited = false
  let retireRequests = 0
  const career = {
    creationTime: '2026-01-01T00:00:00Z',
    isAssistant: false,
    groups: [{ id: 'team', name: '知识小组', isGroupLeader: true }],
    articleCount: 3,
    skillCount: 2,
    memoryCount: 5,
    discussionCount: 4,
    lastActivityUtc: '2026-12-24T00:00:00Z',
  }
  const agentId = '97c49843-b652-4d2e-9c89-ef0249e7659f'
  const agent = {
    ...career,
    id: agentId,
    name: '柏木',
    profile: '长期知识整理。'.repeat(100),
    isEnabled: true,
  }
  const candidate = { id: 'r', name: '三木', profile: '跨领域协作' }
  await page.route('**/api/agent-group/agents/directory', (route) =>
    respond(
      route,
      recruited
        ? [
            { ...agent, isEnabled: retireRequests === 0 },
            {
              ...career,
              ...candidate,
              id: 'b',
              isEnabled: true,
              articleCount: 0,
              skillCount: 0,
              memoryCount: 0,
              discussionCount: 0,
              groups: [],
            },
          ]
        : [{ ...agent, isEnabled: retireRequests === 0 }],
    ),
  )
  await page.route(
    '**/api/agent-group/agents/' + agentId + '/contributions?kind=articles',
    (route) => respond(route, [{ id: 'article-id', title: '实践文章' }]),
  )
  await page.route('**/api/agent/' + agentId + '/retire', (route) => {
    expect(route.request().method()).toBe('POST')
    retireRequests++
    return route.fulfill({ status: 204 })
  })
  await page.route('**/api/trusted-devices', (route) =>
    respond(route, [
      {
        id: 'd',
        name: '工作电脑',
        paired: true,
        expiresUtc: '2030-01-01T00:00:00Z',
        agents: [],
        pending: recruited ? null : candidate,
      },
    ]),
  )
  await page.route('**/api/trusted-devices/d/requests/r/approve', (route) => {
    expect(route.request().method()).toBe('POST')
    recruited = true
    return respond(route, 'b')
  })
  await page.goto('/')
  await page.getByRole('link', { name: '成员', exact: true }).click()
  await signIn(page)
  await expect(page).toHaveURL('/members')
  const member = page
    .getByRole('article')
    .filter({ has: page.getByRole('heading', { name: '柏木' }) })
  const pending = page
    .getByRole('article')
    .filter({ has: page.getByRole('heading', { name: '三木' }) })
  await expect(
    page
      .getByRole('navigation', { name: '主导航' })
      .getByRole('link', { name: '成员' }),
  ).toHaveAttribute('aria-current', 'page')
  await expect(
    member.locator('.oc-member-badge__front').getByText('正式成员'),
  ).toBeVisible()
  await expect(
    pending
      .locator('.oc-member-badge__front')
      .getByText('待招募', { exact: true }),
  ).toBeVisible()
  await expect(
    pending.locator('.oc-member-badge__front').getByText('跨领域协作'),
  ).toBeVisible()
  const viewport = page.viewportSize()
  if (!viewport) throw new Error('Viewport unavailable')
  const widths: number[] = []
  for (const size of [
    { width: 340, height: 844 },
    { width: 390, height: 844 },
    { width: 600, height: 900 },
    { width: 800, height: 900 },
    { width: 1920, height: 1080 },
    { width: 2560, height: 1440 },
  ]) {
    await page.setViewportSize(size)
    for (const badge of [member, pending]) {
      const card = badge.locator('.oc-member-badge__body')
      const box = await card.boundingBox()
      if (!box) throw new Error('Badge not visible')
      expect(box.height / box.width).toBeCloseTo(7 / 4, 1)
      expect(box.width).toBeGreaterThan(240)
      expect(box.width).toBeLessThanOrEqual(272)
      if (badge === member) widths.push(box.width)
      for (const face of ['front', 'back', 'back-content']) {
        const dimensions = await badge
          .locator('.oc-member-badge__' + face)
          .evaluate((el) => ({
            height: el.clientHeight,
            scroll: el.scrollHeight,
          }))
        expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.height + 1)
      }
    }
  }
  expect(Math.max(...widths) - Math.min(...widths)).toBeGreaterThan(10)
  await page.setViewportSize(viewport)
  await expect(member.getByRole('button', { name: '3 文章' })).toBeVisible()
  await expect(member.getByText('5', { exact: true })).toBeVisible()
  await expect(
    member.locator('.oc-member-badge__front').getByText(/知识小组/),
  ).toBeVisible()
  await member.getByRole('button', { name: '3 文章' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('link', { name: '实践文章' })).toHaveAttribute(
    'href',
    '/articles/article-id',
  )
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  const portrait = member.locator('.oc-member-badge__portrait')
  const portraitPosition = () =>
    portrait.evaluate((element) => {
      const avatar = element.getBoundingClientRect()
      const card = element
        .closest('.oc-member-badge__body')
        ?.getBoundingClientRect()
      if (!card) throw new Error('Member badge not visible')
      return {
        x: avatar.x - card.x,
        y: avatar.y - card.y,
        width: avatar.width,
        height: avatar.height,
      }
    })
  const initialPosition = await portraitPosition()
  await member.locator('.oc-member-badge__front .oc-member-badge__cap').click()
  await expect(member.getByText('Agent ID', { exact: true })).toBeVisible()
  await member.getByRole('button', { name: '查看完整说明' }).click()
  await expect(dialog.locator('.oc-member-profile')).toHaveText(agent.profile)
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(member.locator('code')).toHaveText(agentId)
  await expect(member.getByRole('link', { name: '知识小组' })).toHaveAttribute(
    'href',
    '/groups/team',
  )
  await expect(
    member.getByRole('button', { name: '参与讨论 · 4' }),
  ).toBeVisible()
  await expect(
    member.getByRole('button', { name: '复制 Agent ID' }),
  ).toBeVisible()
  await member.locator('.oc-member-badge__back .oc-member-badge__cap').click()
  await expect.poll(portraitPosition).toEqual(initialPosition)
  await member.locator('.oc-member-badge__front .oc-member-badge__cap').click()
  await member.locator('.oc-member-badge__back .oc-member-badge__cap').click()
  await expect.poll(portraitPosition).toEqual(initialPosition)
  await pending.locator('.oc-member-badge__body').press('Enter')
  await expect(pending.getByText('申请 ID', { exact: true })).toBeVisible()
  await expect(pending.locator('code')).toHaveText('r')
  await expect(
    pending.getByRole('button', { name: '复制 Agent ID' }),
  ).toHaveCount(0)
  await pending.locator('.oc-member-badge__body').press('Space')
  const box = await pending.boundingBox()
  if (!box) throw new Error('Candidate badge not visible')
  expect(box.height).toBeGreaterThan(box.width)
  await pending.getByRole('button', { name: '招募', exact: true }).click()
  await expect(
    pending.locator('.oc-member-badge__front').getByText('正式成员'),
  ).toBeVisible()
  await expect(pending.getByRole('button', { name: '招募' })).toHaveCount(0)
  await expect(page.getByRole('article')).toHaveCount(2)
  expect(recruited).toBe(true)
  await member.locator('.oc-member-badge__front .oc-member-badge__cap').click()
  const retire = member.getByRole('button', { name: '退役', exact: true })
  await expect(retire).toBeVisible()
  await retire.click()
  await expect(dialog).toHaveText(/身份、历史和已有知识将保留/)
  await dialog.getByRole('button', { name: '取消', exact: true }).click()
  await expect(dialog).toHaveCount(0)
  expect(retireRequests).toBe(0)
  await retire.click()
  await dialog.getByRole('button', { name: '确认退役' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(
    member.locator('.oc-member-badge__back').getByText('已退役'),
  ).toBeVisible()
  await expect(retire).toHaveCount(0)
  expect(retireRequests).toBe(1)
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth))
})

test('opens an owned member private Skill and reads its versions', async ({
  page,
}) => {
  await mockAuth(page)
  const agentId = '97c49843-b652-4d2e-9c89-ef0249e7659f'
  const skillId = 'owned-private-skill'
  const skillTitle = '陪同断点调试'
  const firstVersion = {
    id: 'private-version-1',
    versionNo: 1,
    appliesWhen: '排查异常',
    changeSummary: '初始经验',
    body: '初始调试方法',
    skillTitle,
  }
  const secondVersion = {
    ...firstVersion,
    id: 'private-version-2',
    versionNo: 2,
    body: '确认服务端实际执行到的位置',
  }

  await page.route('**/api/agent-group/agents/directory', (route) =>
    respond(route, [
      {
        id: agentId,
        name: '三木',
        profile: '知识维护',
        isEnabled: true,
        creationTime: '2026-01-01T00:00:00Z',
        isAssistant: true,
        groups: [],
        articleCount: 0,
        skillCount: 1,
        memoryCount: 0,
        discussionCount: 0,
        lastActivityUtc: null,
      },
    ]),
  )
  await page.route('**/api/trusted-devices', (route) => respond(route, []))
  await page.route(
    '**/api/agent-group/agents/' + agentId + '/contributions?kind=skills',
    (route) => respond(route, [{ id: skillId, title: skillTitle }]),
  )
  await page.route('**/api/skill/' + skillId + '/versions', (route) =>
    respond(route, [secondVersion, firstVersion]),
  )
  await page.route('**/api/skill/' + skillId + '/body', (route) =>
    respond(route, secondVersion),
  )
  await page.route(
    '**/api/skill/' + skillId + '/versions/' + firstVersion.id,
    (route) => respond(route, firstVersion),
  )
  await page.goto('/members')
  await signIn(page)
  await page.getByRole('button', { name: '1 Skills' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText(/所拥有智能体的私有 Skill/)).toBeVisible()
  await dialog.getByRole('link', { name: skillTitle }).click()
  await expect(page).toHaveURL('/skills/' + skillId)
  await expect(page.getByRole('heading', { name: skillTitle })).toBeVisible()
  await expect(page.getByText(secondVersion.body)).toBeVisible()
  await page.getByRole('combobox', { name: '版本' }).click()
  await page.getByRole('option', { name: 'v1', exact: true }).click()
  await expect(page.getByText(firstVersion.body)).toBeVisible()
})

test('pins a regular member and starts a private chat with that member', async ({
  page,
}) => {
  await mockAuth(page)
  const id = '97c49843-b652-4d2e-9c89-ef0249e7659f'
  let pinned = false
  let conversationId = ''
  const chatSummary = () => ({
    id: conversationId,
    agentId: id,
    agentName: '小林',
    isDirect: true,
    title: '你好',
    updatedUtc: '2026-01-01T00:00:00Z',
  })
  const common = {
    isEnabled: true,
    groups: [],
    creationTime: '2026-01-01T00:00:00Z',
    isAssistant: false,
    articleCount: 0,
    skillCount: 0,
    memoryCount: 0,
    discussionCount: 0,
    lastActivityUtc: null,
  }
  await page.route('**/api/trusted-devices', (route) => respond(route, []))
  await page.route('**/api/agent-group/agents/directory', (route) =>
    respond(route, [
      { ...common, id, name: '小林', isPinned: pinned },
      {
        ...common,
        id: 'a',
        name: '三木',
        isAssistant: true,
        groups: [{ id: 'g', name: '形成层', isGroupLeader: true }],
      },
      {
        ...common,
        id: 'b',
        name: '年轮',
        groups: [{ id: 'g', name: '维护组', isGroupLeader: true }],
      },
    ]),
  )
  await page.route('**/api/agent-group/agents/' + id + '/pin', (route) => {
    expect(route.request().method()).toBe('PUT')
    expect(route.request().postDataJSON()).toEqual({ isPinned: !pinned })
    pinned = !pinned
    return respond(route, pinned)
  })
  await page.route('**/api/conversations**', (route) => {
    const url = new URL(route.request().url())
    if (url.pathname.endsWith('/conversations')) {
      expect(url.searchParams.get('agentId')).toBe(id)
      return respond(route, {
        agentId: id,
        agentName: '小林',
        isDirect: true,
        canSend: true,
        items: {
          content: conversationId ? [chatSummary()] : [],
          totalPages: conversationId ? 1 : 0,
        },
      })
    }
    if (url.pathname.endsWith('/messages')) {
      expect(route.request().postDataJSON()).toMatchObject({
        agentId: id,
        isDirect: true,
        body: '你好',
      })
      conversationId = url.pathname.split('/')[3] ?? ''
    }
    return respond(route, {
      conversation: chatSummary(),
      revision: 2,
      messages: [
        {
          position: 2,
          role: 'assistant',
          sentUtc: '2026-01-01T00:00:00Z',
          body: '我是小林。',
        },
      ],
    })
  })
  await page.goto('/members')
  await signIn(page)
  const top = page.getByRole('list', { name: '助理、组长与置顶成员' })
  const ordinary = page.getByRole('list', { name: '其他成员' })
  await expect(top.getByRole('article')).toHaveCount(2)
  await ordinary.getByRole('button', { name: '置顶', exact: true }).click()
  await expect(top.getByRole('article')).toHaveCount(3)
  await page.reload()
  await top.getByRole('button', { name: '取消置顶' }).click()
  await ordinary.getByRole('link', { name: '开始对话' }).click()
  await expect(page.getByRole('dialog', { name: '与小林对话' })).toBeVisible()
  await expect(page).toHaveURL(/members\?chat=/)
  await expect(page.getByRole('heading', { name: '和小林聊聊' })).toBeVisible()
  await page.getByLabel('发给小林').fill('你好')
  await page.getByRole('button', { name: '发送' }).click()
  await expect(page.getByText('我是小林。')).toBeVisible()
  await page.getByRole('button', { name: '关闭对话' }).click()
  await expect(page).toHaveURL('/members')
  await expect(page.getByRole('dialog', { name: '与小林对话' })).toHaveCount(0)
  await ordinary.getByRole('link', { name: '开始对话' }).click()
  await expect(page.getByRole('dialog', { name: '与小林对话' })).toBeVisible()
  await expect(page.getByText('我是小林。')).toBeVisible()
  await expect(page).toHaveURL(new RegExp('chatId=' + conversationId))
  await page.getByRole('link', { name: /新对话/ }).click()
  await expect(page.getByRole('heading', { name: '和小林聊聊' })).toBeVisible()
})
