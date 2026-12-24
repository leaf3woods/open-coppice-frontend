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
  const agent = {
    ...career,
    id: 'a',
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
    '**/api/agent-group/agents/a/contributions?kind=articles',
    (route) => respond(route, [{ id: 'article-id', title: '实践文章' }]),
  )
  await page.route('**/api/agent/a/retire', (route) => {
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
  for (const size of [
    { width: 390, height: 844 },
    { width: 1920, height: 1080 },
    { width: 2560, height: 1440 },
  ]) {
    await page.setViewportSize(size)
    for (const badge of [member, pending]) {
      const card = badge.locator('.oc-member-badge__body')
      await expect(card).toHaveCSS('width', '260px')
      await expect(card).toHaveCSS('height', '456px')
    }
  }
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
  const details = member.locator('.oc-member-badge__back-content')
  await expect
    .poll(() => details.evaluate((el) => el.scrollHeight > el.clientHeight))
    .toBe(true)
  await details.evaluate((el) => {
    el.scrollTop = el.scrollHeight
  })
  await expect
    .poll(() => details.evaluate((el) => el.scrollTop))
    .toBeGreaterThan(0)
  await details.evaluate((el) => {
    el.scrollTop = 0
  })
  await expect(member.locator('code')).toHaveText('a')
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
