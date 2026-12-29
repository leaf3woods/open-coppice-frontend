import { expect, test } from '@playwright/test'
import { choose, mockAuth, respond, signIn } from './support'

test('pairs one device with selected identities, then removes just one grant', async ({
  page,
}) => {
  await mockAuth(page)
  const agents = [
    {
      id: 'a',
      name: '审校',
      groupName: '工程组',
      isAssistant: false,
      groups: [{ id: 'engineering', name: '工程组' }],
    },
    { id: 'b', name: '笔记', groupName: null, isAssistant: true, groups: [] },
  ]
  const device = {
    id: 'd',
    name: '开发机',
    paired: false,
    expiresUtc: '2027-01-01T00:00:00Z',
    agents: [{ agentId: 'a' }, { agentId: 'b' }],
  }
  let created = false
  await page.route('**/api/trusted-devices/options', (route) =>
    respond(route, agents),
  )
  await page.route('**/api/trusted-devices', (route) => {
    expect(route.request().headers().authorization).toBe('Bearer test-token')
    if (route.request().method() === 'POST') {
      expect(route.request().postDataJSON()).toEqual({
        name: '开发机',
        agents: device.agents,
        lifetimeHours: 168,
      })
      created = true
      return respond(route, {
        secret: 'fixture-only-code',
        expiresUtc: '2026-12-18T00:05:00Z',
      })
    }
    return respond(route, created ? [device] : [])
  })
  await page.route('**/api/trusted-devices/d/agents/a', (route) => {
    expect(route.request().method()).toBe('DELETE')
    device.agents = device.agents.filter((x) => x.agentId !== 'a')
    return route.fulfill({ status: 204 })
  })
  await page.route('**/api/agent-group/cards?*', (route) =>
    respond(route, { content: [], totalItems: 0, totalPages: 0 }),
  )
  await page.goto('/groups')
  await signIn(page)
  await expect(page.getByRole('link', { name: '设备授权' })).toHaveCount(0)
  await page.getByRole('button', { name: '账号：reader' }).click()
  await page.getByRole('menuitem', { name: '设备授权' }).click()
  await expect(page).toHaveURL('/account/devices')
  await expect(page.getByRole('heading', { name: '设备授权' })).toBeVisible()
  await page.getByLabel('设备名称').fill('开发机')
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth))
  await expect(page.getByRole('button', { name: '生成配对码' })).toBeEnabled()
  const lifetime = page.getByRole('combobox', { name: '设备授权有效期' })
  await expect(lifetime).toHaveText('24 小时')
  await choose(page, '设备授权有效期', '7 天')
  const reviewer = page.getByRole('checkbox', { name: /审校 工程组/ })
  await reviewer.press('Space')
  await expect(reviewer).toBeChecked()
  await expect(page.locator('.oc-devices__option').first()).toHaveCSS(
    'background-color',
    'rgba(0, 0, 0, 0)',
  )
  await page.getByRole('checkbox', { name: /笔记 个人助理/ }).press('Space')
  await page.getByRole('button', { name: '生成配对码' }).click()
  await expect(page.getByLabel('一次性配对码')).toHaveValue('fixture-only-code')
  await expect(page.getByRole('button', { name: '复制配对码' })).toBeVisible()
  await expect(page.getByText('coppice login')).toBeVisible()
  await page.getByRole('button', { name: '完成，隐藏配对码' }).click()
  await expect(page.getByLabel('一次性配对码')).toHaveCount(0)
  await page.getByRole('button', { name: '移除授权：审校' }).click()
  await page.getByRole('button', { name: '取消' }).click()
  await expect(
    page.getByRole('button', { name: '移除授权：审校' }),
  ).toBeVisible()
  await page.getByRole('button', { name: '移除授权：审校' }).click()
  await page.getByRole('button', { name: '确认撤销' }).click()
  await expect(
    page.getByRole('button', { name: '移除授权：审校' }),
  ).toHaveCount(0)
  await expect(
    page.getByRole('button', { name: '移除授权：笔记' }),
  ).toBeVisible()
})

test('CLI pairing link focuses the form after login without granting access', async ({
  page,
}) => {
  await mockAuth(page)
  await page.route('**/api/trusted-devices/options', (route) =>
    respond(route, []),
  )
  await page.route('**/api/trusted-devices', (route) => {
    if (route.request().method() === 'POST') {
      expect(route.request().postDataJSON()).toMatchObject({
        name: '新电脑',
        agents: [],
      })
      return respond(route, {
        secret: 'empty-code',
        expiresUtc: '2030-01-01T00:00:00Z',
      })
    }
    return respond(route, [])
  })
  await page.goto('/account/devices?pair=true')
  await signIn(page)
  await expect(page).toHaveURL('/account/devices?pair=true')
  await expect(page.getByLabel('设备名称')).toBeFocused()
  await expect(page.getByRole('button', { name: '生成配对码' })).toBeDisabled()
  await page.getByLabel('设备名称').fill('新电脑')
  await page.getByRole('button', { name: '生成配对码' }).click()
  await expect(page.getByLabel('一次性配对码')).toHaveValue('empty-code')
})

test('adds an existing agent to a paired device without replacing its grants', async ({
  page,
}) => {
  await mockAuth(page)
  const grants = [{ agentId: 'a' }]
  await page.route('**/api/trusted-devices/options', (route) =>
    respond(route, [
      { id: 'a', name: '三木', groups: [], isAssistant: true, groupName: null },
      {
        id: 'b',
        name: '小林',
        groups: [{ id: 'rwc', name: 'RWC' }],
        isAssistant: false,
        groupName: 'RWC',
      },
    ]),
  )
  await page.route('**/api/trusted-devices', (route) =>
    respond(route, [
      {
        id: 'd',
        name: '开发机',
        paired: true,
        expiresUtc: '2030-01-01T00:00:00Z',
        agents: grants,
      },
    ]),
  )
  await page.route('**/api/trusted-devices/d/agents', (route) => {
    expect(route.request().method()).toBe('POST')
    expect(route.request().postDataJSON()).toEqual({ agentId: 'b' })
    grants.push({ agentId: 'b' })
    return respond(route, { agentId: 'b', groupId: 'rwc' })
  })
  await page.goto('/account/devices')
  await signIn(page)
  await page.getByRole('button', { name: '添加智能体' }).click()
  await expect(page.getByRole('button', { name: '确认授权' })).toBeDisabled()
  await choose(page, '选择智能体', '小林')
  await expect(page.getByText('授权小组：RWC')).toBeVisible()
  await page.getByRole('button', { name: '确认授权' }).click()
  for (const name of ['三木', '小林'])
    await expect(
      page.getByRole('button', { name: '移除授权：' + name }),
    ).toBeVisible()
})
