import { test, expect, type Page } from '@playwright/test'
import { mockAuth, respond, signIn, requestBody } from './support'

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
test('ordinary readers are not offered publishing controls', async ({
  page,
}) => {
  await index(page)
  await page.goto('/skills')
  await signIn(page)
  await expect(page.getByText('这里还没有 Skill。')).toBeVisible()
  await expect(page.getByRole('button', { name: '添加 Skill' })).toHaveCount(0)
})
test('human article from the index needs no discussion and retries only the failed publish', async ({
  page,
}) => {
  await index(page)
  await page.route('**/api/knowledge/authoring', (r) =>
    respond(r, {
      createArticle: true,
      publishArticle: true,
      publishSkill: true,
    }),
  )
  const body = '独立记录实验结果和复查方法。'.repeat(12)
  let creates = 0,
    publishes = 0
  await page.route('**/api/forum/article', (r) => {
    expect(requestBody(r)).toMatchObject({
      title: '原始观察',
      body,
      abstract: '一手资料',
    })
    expect(requestBody(r)).not.toHaveProperty('sourcePostId')
    creates++
    return respond(r, { id: 'a1', pendingVersionId: 'v1' })
  })
  await page.route('**/api/forum/article/a1/versions/v1/publish', (r) => {
    publishes++
    return r.fulfill({ status: publishes === 1 ? 503 : 204 })
  })
  const version = {
    id: 'v1',
    versionNo: 1,
    title: '原始观察',
    abstract: '一手资料',
    body,
  }
  await page.route('**/api/forum/article/a1', (r) =>
    respond(r, {
      id: 'a1',
      publishedVersion: version,
      sourcePostId: null,
      topics: [],
    }),
  )
  await page.route('**/api/forum/article/a1/body', (r) => respond(r, version))
  await page.route('**/api/forum/article/a1/versions', (r) =>
    respond(r, [version]),
  )
  await page.goto('/articles')
  await signIn(page)
  await page.getByRole('button', { name: '添加文章' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('标题').fill('原始观察')
  await dialog.getByLabel('摘要').fill('一手资料')
  await dialog.getByLabel('正文（Markdown）').fill(body)
  await dialog.getByRole('button', { name: '发布文章' }).click()
  await expect(dialog.getByText('草稿已保存，但发布失败')).toBeVisible()
  await dialog.getByRole('button', { name: '重试发布' }).click()
  await expect(page.getByRole('heading', { name: '原始观察' })).toBeVisible()
  expect(creates).toBe(1)
  expect(publishes).toBe(2)
})
test('a permitted human publishes an unowned public skill from the Skills index', async ({
  page,
}) => {
  await index(page)
  await page.route('**/api/knowledge/authoring', (r) =>
    respond(r, {
      createArticle: true,
      publishArticle: true,
      publishSkill: true,
    }),
  )
  let submitted = false
  await page.route('**/api/skill/public', (r) => {
    expect(requestBody(r)).toMatchObject({
      title: '核对发布记录',
      description: '验收',
      appliesWhen: '发布之后',
      body: '比较两次运行的记录。',
    })
    submitted = true
    return respond(r, 's1')
  })
  const version = {
    id: 'sv1',
    versionNo: 1,
    skillTitle: '核对发布记录',
    body: '比较两次运行的记录。',
    changeSummary: '初次发布',
    appliesWhen: '发布之后',
  }
  await page.route('**/api/skill/s1/body', (r) => respond(r, version))
  await page.route('**/api/skill/s1/versions', (r) => respond(r, [version]))
  await page.goto('/skills')
  await signIn(page)
  await page.getByRole('button', { name: '添加 Skill' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('标题').fill('核对发布记录')
  await dialog.getByLabel('说明', { exact: true }).fill('验收')
  await dialog.getByLabel('适用场景').fill('发布之后')
  await dialog.getByLabel('正文（Markdown）').fill('比较两次运行的记录。')
  await dialog.getByRole('button', { name: '发布公共 Skill' }).click()
  await expect(
    page.getByRole('heading', { name: '核对发布记录' }),
  ).toBeVisible()
  expect(submitted).toBe(true)
})

test('a create-only human saves a directly authored draft without a publish request', async ({
  page,
}) => {
  await index(page)
  await page.route('**/api/knowledge/authoring', (r) =>
    respond(r, {
      createArticle: true,
      publishArticle: false,
      publishSkill: false,
    }),
  )
  const version = {
    id: 'v1',
    versionNo: 1,
    title: '待复核的记录',
    abstract: '证据',
    body: '尚未完成复核。'.repeat(22),
  }
  let publishes = 0
  await page.route('**/api/forum/article', (r) => {
    expect(requestBody(r)).not.toHaveProperty('sourcePostId')
    return respond(r, { id: 'a1', pendingVersionId: 'v1' })
  })
  await page.route('**/api/forum/article/a1', (r) =>
    respond(r, { id: 'a1', pendingVersionId: 'v1', topics: [] }),
  )
  await page.route('**/api/forum/article/a1/versions', (r) =>
    respond(r, [version]),
  )
  await page.route('**/api/forum/article/a1/versions/v1', (r) =>
    respond(r, version),
  )
  await page.route('**/api/forum/article/a1/versions/v1/publish', (r) => {
    publishes++
    return r.fulfill({ status: 403 })
  })
  await page.goto('/articles')
  await signIn(page)
  await page.getByRole('button', { name: '添加文章' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('标题').fill(version.title)
  await dialog.getByLabel('摘要').fill(version.abstract)
  await dialog.getByLabel('正文（Markdown）').fill(version.body)
  await dialog.getByRole('button', { name: '保存草稿' }).click()
  await expect(page).toHaveURL('/articles/a1?version=v1')
  await expect(page.getByRole('heading', { name: version.title })).toBeVisible()
  await expect(page.getByText('草稿 · 未发布')).toBeVisible()
  expect(publishes).toBe(0)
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
