import { test, expect, type Page } from '@playwright/test'
import { mockAuth, respond, signIn } from './support'

async function index(page: Page) {
  await mockAuth(page)
  await page.route('**/api/forum/topic?*', (r) =>
    respond(r, { content: [], totalPages: 0, totalItems: 0 }),
  )
  await page.route('**/api/forum/article?*', (r) =>
    respond(r, { content: [], totalPages: 0, totalItems: 0 }),
  )
  await page.route('**/api/skill?*', (r) => respond(r, []))
}
test('tabs share login, retain it across refresh and Lab, and synchronize logout without persisting a bearer', async ({
  page,
  context,
}) => {
  await index(page)
  await page.goto('/articles')
  await signIn(page)
  await expect(
    page.getByRole('heading', { name: '文章', exact: true }),
  ).toBeVisible()
  await page.goto('/lab')
  const second = await context.newPage()
  await index(second)
  await second.goto('/articles')
  await expect(
    second.getByRole('button', { name: '账号：reader' }),
  ).toBeVisible()
  await second.reload()
  await expect(
    second.getByRole('button', { name: '账号：reader' }),
  ).toBeVisible()
  expect(
    await second.evaluate(() => JSON.stringify(localStorage)),
  ).not.toContain('test-token')
  await second.route('**/api/home/logout', (r) => respond(r, null))
  await second.getByRole('button', { name: '账号：reader' }).click()
  await second.getByRole('menuitem', { name: '退出登录' }).click()
  await expect(
    second.getByRole('link', { name: '登录', exact: true }).first(),
  ).toBeVisible()
  await page.goto('/articles')
  await expect(page).toHaveURL(/\/login\?next=/)
})
test('a genuinely expired token clears the account while idle; a forbidden read does not', async ({
  page,
}) => {
  const expiry = Math.floor(Date.now() / 1000) + 30
  await page.clock.install()
  const token =
    'x.' +
    Buffer.from(JSON.stringify({ exp: expiry })).toString('base64url') +
    '.test'
  await index(page)
  await mockAuth(page, token)
  await page.route('**/api/forum/article?*', (r) => r.fulfill({ status: 403 }))
  await page.goto('/articles')
  await signIn(page)
  await expect(
    page.getByRole('alert').filter({ hasText: '没有权限' }),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: '账号：reader' })).toBeVisible()
  await page.clock.fastForward(31_000)
  await expect(page).toHaveURL(/\/login\?next=%2Farticles/)
  await expect(page.getByRole('button', { name: '账号：reader' })).toHaveCount(
    0,
  )
})
test('a late logout from one tab cannot erase a newer shared login', async ({
  page,
  context,
}) => {
  await index(page)
  await page.goto('/articles')
  await signIn(page)
  const second = await context.newPage()
  await index(second)
  await second.goto('/articles')
  await expect(
    second.getByRole('button', { name: '账号：reader' }),
  ).toBeVisible()
  let release: (() => void) | undefined
  const held = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route('**/api/home/logout', async (r) => {
    await held
    return respond(r, null)
  })
  await page.getByRole('button', { name: '账号：reader' }).click()
  const started = page.waitForRequest('**/api/home/logout')
  await page.getByRole('menuitem', { name: '退出登录' }).click()
  await started
  await second.route('**/api/forum/article?*', (r) =>
    r.request().headers().authorization === 'Bearer test-token'
      ? r.fulfill({ status: 401 })
      : respond(r, { content: [], totalItems: 0, totalPages: 0 }),
  )
  await second.reload()
  await expect(second).toHaveURL(/\/login\?next=/)
  await mockAuth(second, 'new-token')
  await signIn(second)
  const hasNewSession = () =>
    page.evaluate(
      () =>
        sessionStorage
          .getItem('open-coppice.session.v1')
          ?.includes('"token":"new-token"') ?? false,
    )
  await expect.poll(hasNewSession).toBe(true)
  const done = page.waitForResponse('**/api/home/logout')
  release?.()
  await done
  await expect(page.getByRole('button', { name: '账号：reader' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: '账号：reader' })).toBeVisible()
  expect(await hasNewSession()).toBe(true)
})
