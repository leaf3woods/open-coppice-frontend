import { expect, test, type Page } from '@playwright/test'
import { choose, respond, signIn, mockAuth, captcha, topics } from './support'
async function themeControls(page: Page) {
  const menu = page.getByRole('button', { name: '打开导航' })
  if (await menu.isVisible()) await menu.click()
  return page.locator('.oc-surface-controls:visible')
}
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
  await page.route('**/api/forum/topic/tree', (route) =>
    respond(route, {
      canManage: false,
      items: [
        { ...topics[0], code: 'work', parentId: null },
        { ...topics[1], code: 'work.review', parentId: 'topic-1' },
      ],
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

  await page
    .getByRole('heading', { name: '发布流程 ›' })
    .getByRole('link')
    .click()
  await page
    .getByRole('heading', { name: '复核方法 ›' })
    .getByRole('link')
    .click()
  await expect(
    page.getByRole('navigation', { name: '主题路径' }),
  ).toContainText('发布流程')
  await expect(page.getByText('work.review', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: '移动主题' })).toHaveCount(0)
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
test('restores scrolling when the mobile menu reaches desktop width', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 830 })
  await page.goto('/')
  await page.getByRole('button', { name: '打开导航' }).click()
  await expect(page.locator('body')).toHaveCSS('overflow', 'hidden')
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden')
})

test('a manager creates a nested topic and moves it to the root', async ({
  page,
}) => {
  await mockAuth(page)
  const root = {
    id: 'parent',
    name: '工作',
    code: 'work',
    parentId: null,
    aliases: [],
    description: '工作主题',
  }
  let child:
    | {
        id: string
        name: string
        code: string
        parentId: string | null
        description: string
        aliases: string[]
      }
    | undefined
  await page.route('**/api/forum/topic/tree', (route) =>
    respond(route, { canManage: true, items: child ? [root, child] : [root] }),
  )
  await page.route('**/api/forum/topic', (route) => {
    expect(route.request().postDataJSON()).toEqual({
      name: '研发',
      codeSegment: 'dev',
      description: '知识',
      parentId: 'parent',
    })
    child = {
      id: 'child',
      name: '研发',
      code: 'work.dev',
      parentId: 'parent',
      description: '知识',
      aliases: [],
    }
    return respond(route, child)
  })
  await page.route('**/api/forum/topic/child/move', (route) => {
    expect(route.request().postDataJSON()).toEqual({ parentId: null })
    if (!child) throw new Error('Missing topic')
    child = { ...child, code: 'dev', parentId: null }
    return respond(route, child)
  })
  await page.goto('/topics?topic=parent')
  await signIn(page)
  await page.getByRole('button', { name: '新建子主题' }).click()
  await page.getByLabel('主题名称').fill('研发')
  await page.getByLabel('当前层标识').fill('dev')
  await page.getByLabel('主题说明').fill('知识')
  await page.getByRole('button', { name: '创建主题' }).click()
  await expect(page.getByText('work.dev', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: '移动主题' }).click()
  await choose(page, '父主题', '根层级')
  await page.getByRole('button', { name: '确认移动' }).click()
  await expect(page.getByText('dev', { exact: true })).toBeVisible()
})
