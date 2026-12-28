import { expect, test } from '@playwright/test'
import { mockAuth, signIn, respond, requestBody } from './support'
import { mockGroupApi } from './group-api'

test('appoints, replaces and releases through member badges and keeps the discussion workspace', async ({
  page,
}, testInfo) => {
  await mockAuth(page)
  await mockGroupApi(page)
  const people = ['三木', '松木', '柏木', '退役成员'].map((name, i) => ({
    id: String(i + 1),
    name,
    isEnabled: i !== 3,
    profile: '负责知识整理。',
    preferences: {},
  }))
  let agent: (typeof people)[number] | null = null
  let grants: string[] = []
  const calls: (string | null)[] = []
  let rejectNext = false
  const data = () => ({ agent, topicId: 'work', contributorAgentIds: grants })
  await page.route('**/api/agent-group/agents', (route) =>
    respond(route, people),
  )
  await page.route('**/api/agent-group/agents/directory', (route) =>
    respond(
      route,
      people.map((person) => ({
        ...person,
        creationTime: '2026-01-01T00:00:00Z',
        isAssistant: person.id === agent?.id,
        groups: [],
        articleCount: 0,
        skillCount: 0,
        memoryCount: 0,
        discussionCount: 0,
        lastActivityUtc: null,
      })),
    ),
  )
  await page.route('**/api/assistant-appointment', (route) => {
    if (route.request().method() === 'GET') return respond(route, data())
    expect(route.request().method()).toBe('PUT')
    const id = requestBody(route).agentId
    if (id !== null && typeof id !== 'string')
      throw new Error('Missing agentId')
    calls.push(id)
    if (rejectNext) {
      rejectNext = false
      return respond(route, null, 403)
    }
    agent = people.find((a) => a.id === id) ?? null
    grants = grants.filter((value) => value !== id)
    return respond(route, data())
  })
  await page.route('**/api/assistant-appointment/contributors', (route) => {
    expect(route.request().method()).toBe('PUT')
    grants = route.request().postDataJSON() as string[]
    return respond(route, data())
  })
  const work = {
    id: 'work',
    name: '助理工作台',
    parentId: null,
    isEnabled: true,
    code: 'work',
  }
  await page.route('**/api/forum/topic**', (route) =>
    respond(route, { content: [work], totalItems: 1, totalPages: 1 }),
  )
  await page.route('**/api/forum/post?*', (route) =>
    respond(route, { content: [], totalItems: 0, totalPages: 0 }),
  )
  await page.goto('/members')
  await signIn(page)
  await expect(page.getByRole('link', { name: '个人助理' })).toHaveCount(0)
  const badge = (name: string) =>
    page
      .getByRole('article')
      .filter({ has: page.getByRole('heading', { name, exact: true }) })
  const flip = async (name: string) => {
    await badge(name).locator('.oc-member-badge__body').press('Enter')
  }
  const action = (name: string, label: string) =>
    badge(name).getByRole('button', { name: label, exact: true })
  const status = (name: string) =>
    badge(name)
      .locator('.oc-member-badge__front')
      .getByText('助理', { exact: true })
  const dialog = page.getByRole('dialog')
  await flip('退役成员')
  await expect(action('退役成员', '设为助理')).toHaveCount(0)
  await flip('三木')
  await action('三木', '设为助理').click()
  await dialog.getByRole('button', { name: '取消', exact: true }).click()
  expect(calls).toEqual([])
  await action('三木', '设为助理').click()
  await dialog.getByRole('button', { name: '确认任命' }).click()
  await expect(action('三木', '解除助理')).toBeVisible()
  await flip('三木')
  await expect(status('三木')).toBeVisible()
  expect(calls).toEqual(['1'])
  const viewport = page.viewportSize()
  if (!viewport) throw new Error('Viewport unavailable')
  for (const size of [
    { width: 340, height: 844 },
    { width: 2560, height: 1440 },
  ]) {
    await page.setViewportSize(size)
    const card = badge('三木').locator('.oc-member-badge__body')
    const box = await card.boundingBox()
    if (!box) throw new Error('Assistant badge unavailable')
    expect(box.height / box.width).toBeCloseTo(7 / 4, 1)
    for (const face of ['front', 'back', 'back-content']) {
      const { height, scroll } = await badge('三木')
        .locator('.oc-member-badge__' + face)
        .evaluate((el) => ({
          height: el.clientHeight,
          scroll: el.scrollHeight,
        }))
      expect(scroll).toBeLessThanOrEqual(height + 1)
    }
  }
  await page.setViewportSize(viewport)
  await badge('三木').screenshot({
    path: testInfo.outputPath('assistant-front.png'),
  })

  await page.getByRole('link', { name: '讨论', exact: true }).click()
  await page.getByRole('link', { name: '助理工作台', exact: true }).click()
  await expect(page).toHaveURL('/discussions?topic=work')
  await page.getByRole('button', { name: '协作成员', exact: true }).click()
  await expect(dialog.getByText('现任助理：三木')).toBeVisible()
  await expect(dialog.getByRole('checkbox', { name: '三木' })).toHaveCount(0)
  await expect(dialog.getByRole('checkbox', { name: '退役成员' })).toHaveCount(
    0,
  )
  await dialog.getByText('柏木', { exact: true }).click()
  await expect(dialog.getByRole('checkbox', { name: '柏木' })).toBeChecked()
  await dialog.getByRole('button', { name: '保存协作范围' }).click()
  await expect.poll(() => grants).toEqual(['3'])
  await expect(dialog).toHaveCount(0)

  await page.getByRole('link', { name: '成员', exact: true }).click()
  await flip('松木')
  await action('松木', '设为助理').click()
  await expect(dialog).toContainText('将接替「三木」')
  rejectNext = true
  await dialog.getByRole('button', { name: '确认任命' }).click()
  await expect(dialog.getByText('未能更新助理职务')).toBeVisible()
  await dialog.getByRole('button', { name: '确认任命' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(action('松木', '解除助理')).toBeVisible()
  await flip('松木')
  await expect(status('松木')).toBeVisible()
  await expect(status('三木')).toHaveCount(0)
  expect(calls).toEqual(['1', '2', '2'])
  expect(grants).toEqual(['3'])
  await flip('三木')
  await expect(action('三木', '设为助理')).toBeVisible()
  await flip('松木')
  await action('松木', '解除助理').click()
  await dialog.getByRole('button', { name: '确认解除' }).click()
  await expect(action('松木', '设为助理')).toBeVisible()
  await flip('松木')
  await expect(status('松木')).toHaveCount(0)
  expect(calls).toEqual(['1', '2', '2', null])
  expect(agent).toBeNull()
  await page.getByRole('link', { name: '讨论', exact: true }).click()
  await page.getByRole('link', { name: '助理工作台', exact: true }).click()
  await expect(page).toHaveURL('/discussions?topic=work')
  await page.getByRole('button', { name: '协作成员', exact: true }).click()
  await expect(dialog.getByRole('checkbox', { name: '柏木' })).toBeChecked()
  await expect(dialog.getByRole('checkbox', { name: '三木' })).not.toBeChecked()
  await expect(dialog.getByRole('checkbox', { name: '松木' })).not.toBeChecked()
})
