import { expect, test } from '@playwright/test'
import { choose, respond, signIn, mockAuth, captcha, topics } from './support'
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

  const releaseTopic = page.getByRole('heading', {
    name: '发布流程',
    exact: true,
  })
  await expect(releaseTopic).toBeVisible()
  const tree = page.getByRole('navigation', { name: '主题树' })
  const browseTree = page.getByRole('button', { name: '浏览主题层级' })
  await expect(page.getByRole('searchbox', { name: '搜索主题' })).toBeVisible()
  if (await browseTree.isVisible()) {
    await expect(tree).toBeHidden()
    await browseTree.click()
    await expect(tree).toBeVisible()
    await page.getByRole('button', { name: '收起主题层级' }).click()
    await expect(tree).toBeHidden()
  } else {
    await expect(tree).toBeVisible()
  }

  await releaseTopic.getByRole('link').click()
  await page
    .getByRole('heading', { name: '复核方法', exact: true })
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
  await expect(page.getByRole('button', { name: '账号：reader' })).toHaveCount(
    0,
  )
  await expect(
    page.getByRole('alert').filter({ hasText: '登录状态已失效' }),
  ).toBeVisible()
  await expect(page).toHaveURL(/\/login\?next=%2Fskills$/)
  await signIn(page)
  await expect(page.getByRole('link', { name: /复核版本/ })).toBeVisible()
  expect(skillCalls).toBeGreaterThanOrEqual(2)
})
test('switches surfaces and can follow or freeze the system theme', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  const root = page.locator('html')
  const manual = page.getByRole('group', { name: '明暗切换' })
  const follow = manual.getByRole('button', { name: '林间（跟随系统）' })
  await expect(manual.getByRole('button')).toHaveCount(3)
  await expect(manual).toHaveClass(/(^|\s)oc-segmented-switch(\s|$)/)
  expect((await manual.boundingBox())?.width).toBeLessThan(240)
  expect(
    (await manual.locator('.oc-segmented-switch__thumb').boundingBox())?.width,
  ).toBeLessThan(80)
  await expect(follow).toHaveAttribute('aria-pressed', 'true')
  await expect(follow).toHaveText('林间')
  await expect(manual.locator('.oc-segmented-switch__thumb')).toHaveCSS(
    'background-color',
    'rgb(199, 243, 107)',
  )
  await expect(root).toHaveAttribute('data-surface', 'understory')
  await manual.getByRole('button', { name: '林冠' }).click()
  await expect(follow).toHaveAttribute('aria-pressed', 'false')
  await expect(root).toHaveAttribute('data-surface', 'canopy')
  await manual.getByRole('button', { name: '林下' }).click()
  await expect(root).toHaveAttribute('data-surface', 'understory')
  await follow.press('Space')
  await expect(follow).toHaveAttribute('aria-pressed', 'true')
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(root).toHaveAttribute('data-surface', 'canopy')
  await expect(follow).toHaveAttribute('aria-pressed', 'true')
  await manual.getByRole('button', { name: '林冠' }).click()
  await expect(follow).toHaveAttribute('aria-pressed', 'false')
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(root).toHaveAttribute('data-surface', 'canopy')
  await page.reload()
  await expect(follow).toHaveAttribute('aria-pressed', 'false')
  await expect(root).toHaveAttribute('data-surface', 'canopy')
})
test('keeps six sections reachable from a single responsive nav with a current destination', async ({
  page,
}) => {
  await mockAuth(page)
  await page.route('**/api/skill?*', (route) => respond(route, []))
  await page.route('**/api/forum/topic?*', (route) =>
    respond(route, { content: [], totalItems: 0, totalPages: 0 }),
  )
  await page.setViewportSize({ width: 320, height: 830 })
  await page.goto('/')
  const nav = page.getByRole('navigation', { name: '主导航' })
  await expect(nav.getByRole('link')).toHaveCount(7)
  const skills = nav.getByRole('link', { name: 'Skills', exact: true })
  await expect(skills).toBeVisible()
  expect((await skills.boundingBox())?.height).toBeGreaterThanOrEqual(44)
  await skills.click()
  await signIn(page)
  await expect(page).toHaveURL('/skills')
  await expect(skills).toHaveAttribute('aria-current', 'page')
  await expect(
    page.getByRole('heading', { name: '这里还没有 Skill。' }),
  ).toBeVisible()
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320)
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(nav.getByRole('link')).toHaveCount(7)
  await expect(skills).toHaveAttribute('aria-current', 'page')
  await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden')
  await page.getByRole('link', { name: '设计工作台' }).click()
  await expect(page).toHaveURL('/lab')
  await page.getByRole('link', { name: '返回站点' }).click()
  await expect(page).toHaveURL('/')
})

test('topic search ranks complete aliases before partial and description matches', async ({
  page,
}) => {
  await mockAuth(page)
  const items = [
    {
      id: 'description',
      name: 'A description',
      code: 'description',
      parentId: null,
      description: 'Pagination',
      aliases: [],
    },
    {
      id: 'partial',
      name: 'B partial',
      code: 'partial',
      parentId: null,
      description: 'Other',
      aliases: ['PaginationDto'],
    },
    {
      id: 'exact',
      name: 'Z exact',
      code: 'exact',
      parentId: null,
      description: 'Other',
      aliases: ['Pagination', '分页查询'],
    },
  ]
  await page.route('**/api/forum/topic/tree', (route) =>
    respond(route, { canManage: false, items }),
  )
  await page.goto('/topics?q=PAGINATION')
  await signIn(page)
  const rows = page.locator('.oc-topic-grid > li h2')
  await expect(rows).toHaveText(['Z exact', 'B partial', 'A description'])
  await page.goto('/topics?q=' + encodeURIComponent('分页'))
  await expect(rows).toHaveText(['Z exact'])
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
      aliases: ['Development', 'Engineering'],
      parentId: 'parent',
    })
    child = {
      id: 'child',
      name: '研发',
      code: 'work.dev',
      parentId: 'parent',
      description: '知识',
      aliases: ['Development', 'Engineering'],
    }
    return respond(route, child)
  })
  await page.route('**/api/forum/topic/child', (route) => {
    expect(route.request().postDataJSON()).toEqual({
      name: '研发',
      description: '知识',
      aliases: ['Programming'],
    })
    if (!child) throw new Error('Missing topic')
    child = { ...child, aliases: ['Programming'] }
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
  await page.getByLabel('别名').fill('Development\nEngineering')
  await page.getByRole('button', { name: '创建主题' }).click()
  await expect(page.getByText('work.dev', { exact: true })).toBeVisible()
  await expect(page.getByText('别名 · Development · Engineering')).toBeVisible()
  await page.getByRole('button', { name: '编辑主题' }).click()
  await expect(page.getByLabel('别名')).toHaveValue('Development\nEngineering')
  await page.getByLabel('别名').fill('Programming')
  await page.getByRole('button', { name: '保存主题' }).click()
  await expect(page.getByText('别名 · Programming')).toBeVisible()
  await page.getByRole('button', { name: '移动主题' }).click()
  await choose(page, '父主题', '根层级')
  await page.getByRole('button', { name: '确认移动' }).click()
  await expect(page.getByText('dev', { exact: true })).toBeVisible()
})

test('header uses one damped underline without a selected background', async ({
  page,
}) => {
  await mockAuth(page)
  await page.route('**/api/skill?*', (route) => respond(route, []))
  await page.route('**/api/forum/topic?*', (route) =>
    respond(route, { content: [], totalItems: 0, totalPages: 0 }),
  )
  await page.route('**/api/forum/topic/tree', (route) =>
    respond(route, { canManage: false, items: [] }),
  )
  await page.goto('/skills')
  await signIn(page)
  const nav = page.getByRole('navigation', { name: '主导航' })
  const indicator = nav.locator('.oc-sliding-indicator')
  await expect(indicator).toHaveCount(1)
  const skills = nav.getByRole('link', { name: 'Skills', exact: true })
  await expect(skills).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await expect(indicator).toHaveCSS('transition-duration', /0\.34s/)
  const topic = nav.getByRole('link', { name: '主题' })
  await topic.click()
  await expect(topic).toHaveAttribute('aria-current', 'page')
  await expect(topic).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await expect
    .poll(async () => {
      const line = await indicator.boundingBox()
      const item = await topic.boundingBox()
      return line && item
        ? Math.abs(line.x - item.x - 10) +
            Math.abs(line.width - item.width + 20)
        : 100
    })
    .toBeLessThan(2)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(indicator).toHaveCSS('transition-duration', '0s')
})

test('knowledge entry symbols share responsive motion with the Lab', async ({
  page,
}, testInfo) => {
  await page.goto('/')
  const library = page.getByRole('region', { name: '浏览知识库' })
  const links = library.getByRole('link')
  await expect(links).toHaveCount(4)
  for (const to of ['/topics', '/discussions', '/articles', '/skills']) {
    const entry = library.locator('a[href="' + to + '"]')
    await expect(entry).toBeVisible()
    await expect(
      entry.locator('.oc-knowledge-entry__symbol svg'),
    ).toHaveAttribute('width', '23')
  }
  const first = links.first()
  const icon = first.locator('.oc-knowledge-entry__symbol svg')
  const arrow = first.locator('.oc-knowledge-entry__arrow')
  await expect(icon).toHaveCSS('transition-timing-function', /cubic-bezier/)
  if (testInfo.project.name === 'chromium') {
    await first.hover()
    await expect(icon).toHaveCSS('transform', 'matrix(1.1, 0, 0, 1.1, 0, 0)')
    await expect(arrow).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 4, 0)')
  }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(icon).toHaveCSS('transition-duration', '0s')
  await expect(icon).toHaveCSS('transform', 'none')
  await expect(arrow).toHaveCSS('transform', 'none')
  await page.goto('/lab')
  const preview = page.getByRole('region', { name: '知识入口' })
  await expect(preview.getByRole('link')).toHaveCount(4)
  await expect(preview.locator('.oc-knowledge-entry__symbol svg')).toHaveCount(
    4,
  )
})
