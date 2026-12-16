import { expect, test, type Page } from '@playwright/test'
import { respond, signIn, mockAuth, captcha, topics } from './support'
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
