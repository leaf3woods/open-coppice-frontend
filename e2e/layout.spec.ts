import { expect, test, type Page } from '@playwright/test'
import { articleId, mockAuth, postId, respond, signIn, topics } from './support'
import { agentId, mockGroupApi, groupId } from './group-api'

async function expectPageToFit(page: Page) {
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth))
}

test('group cards keep a readable summary and bounded member drawer with long content', async ({
  page,
}, info) => {
  await page.setViewportSize({
    width: info.project.name === 'chromium' ? 1440 : 390,
    height: 900,
  })
  const description =
    '负责版本发布、复查和复盘，保证不同来源的证据能够被复用。'.repeat(36)
  await mockAuth(page)
  await mockGroupApi(page, {
    group: {
      id: groupId,
      name: '发布工程组',
      description,
      workspace: 'projects/' + 'longprojectpath'.repeat(20),
      leaderAgentId: agentId,
    },
    agents: Array.from({ length: 22 }, (_, index) => ({
      id: index ? 'agent-' + String(index + 1) : agentId,
      name: index ? '发布成员 ' + String(index + 1) : '协调员',
      isEnabled: true,
      profile: '核对发布顺序，并记录异常与证据。'.repeat(36),
      preferences: { model: 'model/' + 'customprovider'.repeat(20) },
    })),
  })
  await page.goto('/groups')
  await signIn(page)
  const card = page.locator('#group-' + groupId)
  const members = card.getByRole('button', { name: '成员详情' })
  await expect(members).toHaveAttribute('aria-expanded', 'false')
  await expect(card.getByRole('link', { name: '查看智能体' })).toBeVisible()
  expect((await card.boundingBox())?.height).toBeLessThan(600)
  const gridWidth =
    (await page.locator('.oc-group-grid').boundingBox())?.width ?? 0
  const cardWidth = (await card.boundingBox())?.width ?? 0
  if (info.project.name === 'chromium') {
    expect(cardWidth).toBeLessThan(gridWidth * 0.55)
    expect(cardWidth).toBeGreaterThanOrEqual(512)
  } else {
    expect(cardWidth).toBeCloseTo(gridWidth, 0)
  }
  await expectPageToFit(page)

  await members.press('Enter')
  const list = card.getByRole('list', { name: '小组成员' })
  await expect(list).toBeVisible()
  await expect
    .poll(() => list.evaluate((el) => el.clientHeight))
    .toBeGreaterThan(0)
  expect(await list.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(
    true,
  )
  await expect(card.getByRole('button', { name: '添加成员' })).toBeVisible()
  await expectPageToFit(page)
  await card.getByRole('link', { name: '发布工程组' }).click()
  await expect(page).toHaveURL('/groups/' + groupId)
  await page.getByText('完整小组描述', { exact: true }).click()
  await expect(
    page.getByText(description, { exact: true }).last(),
  ).toBeVisible()
})

test('group cards fill available columns without stretching or overflow', async ({
  page,
}) => {
  const word = 'longIdentifierWithoutSpaces'
  const workspace = 'D:/projects/' + word.repeat(15)
  const groups = Array.from({ length: 3 }, (_, index) => {
    const agent = {
      id: 'member-' + String(index),
      name: '协调员' + word.repeat(5),
      profile: word.repeat(25),
      isEnabled: true,
      preferences: {
        model: word.repeat(12),
        reasoningEffort: 'medium',
      },
    }
    return {
      id: 'grid-' + String(index),
      name: '小组 ' + String(index) + word.repeat(4),
      description: word.repeat(25),
      workspace,
      leaderAgentId: agent.id,
      knowledgeTopics: [],
      agents: [agent],
      activeAgent: agent,
    }
  })
  await mockAuth(page)
  await page.route('**/api/agent-group/cards?*', (route) =>
    respond(route, {
      content: groups,
      totalItems: groups.length,
      totalPages: 1,
    }),
  )
  await page.setViewportSize({ width: 1378, height: 900 })
  await page.goto('/groups')
  await signIn(page)
  const grid = page.locator('.oc-group-grid')
  const cards = grid.locator(':scope > li > article')
  await expect(cards).toHaveCount(3)
  async function positions() {
    const [first, second, third] = await cards.evaluateAll((elements) =>
      elements.map((element) => {
        const box = element.getBoundingClientRect()
        return { x: box.x, y: box.y, width: box.width }
      }),
    )
    if (!first || !second || !third) throw new Error('Expected three cards')
    return [first, second, third] as const
  }

  const [first, second, third] = await positions()
  expect(first.y).toBeCloseTo(second.y, 0)
  expect(second.x).toBeGreaterThan(first.x)
  expect(third.x).toBeCloseTo(first.x, 0)
  expect(third.y).toBeGreaterThan(first.y)
  expect(first.width).toBeGreaterThanOrEqual(512)
  expect(second.width).toBeCloseTo(first.width, 0)
  await expect(cards.first().getByText('工作区', { exact: true })).toBeVisible()
  await expect(
    cards.first().getByRole('link', { name: '查看智能体' }),
  ).toBeVisible()
  await expect(
    cards.first().getByRole('button', { name: '管理小组知识' }),
  ).toBeVisible()
  await expect(
    cards.first().locator('.oc-group-card__workspace dd'),
  ).toHaveAttribute('title', workspace)
  await expectPageToFit(page)

  const memberToggle = cards.first().getByRole('button', { name: '成员详情' })
  await memberToggle.press('Enter')
  await expect(memberToggle).toHaveAttribute('aria-expanded', 'true')
  await expect(
    cards.first().getByRole('button', { name: '添加成员' }),
  ).toBeVisible()
  await expectPageToFit(page)

  for (const width of [1024, 390]) {
    await page.setViewportSize({ width, height: 900 })
    const [a, b, c] = await positions()
    expect(a.x).toBeCloseTo(b.x, 0)
    expect(a.x).toBeCloseTo(c.x, 0)
    expect(b.y).toBeGreaterThan(a.y)
    expect(c.y).toBeGreaterThan(b.y)
    expect(a.width).toBeCloseTo((await grid.boundingBox())?.width ?? 0, 0)
    await expectPageToFit(page)
    await expect(
      cards.first().getByRole('button', { name: '添加成员' }),
    ).toBeVisible()
  }
})

test('article title, table, code and topic fit without pushing metadata ahead of the body', async ({
  page,
}, info) => {
  await page.setViewportSize({
    width: info.project.name === 'chromium' ? 1440 : 390,
    height: 900,
  })
  const word = 'deployreportreferencewithoutspaces'
  const title = '发布验证手册 ' + word.repeat(4)
  const record = {
    id: 'version-1',
    versionNo: 1,
    title,
    abstract: '从可以执行的回滚计划开始。'.repeat(32),
    body:
      '## 首个验证步骤\n\n查看 ' +
      word.repeat(10) +
      '\n\n| 实验 | 结果 |\n| --- | --- |\n| ' +
      word.repeat(12) +
      ' | 完成 |\n\n```txt\n' +
      word.repeat(15) +
      '\n```',
  }
  await mockAuth(page)
  const articlePath = '**/api/forum/article/' + articleId
  await page.route(articlePath, (route) =>
    respond(route, {
      id: articleId,
      sourcePostId: postId,
      topics: [{ ...topics[0], name: word.repeat(7) }],
    }),
  )
  await page.route(articlePath + '/versions', (route) =>
    respond(route, [record]),
  )
  await page.route(articlePath + '/body', (route) => respond(route, record))
  await page.goto('/articles/' + articleId)
  await signIn(page)
  await expect(page.getByRole('heading', { name: title })).toBeVisible()
  if (info.project.name !== 'chromium') {
    const heading = page.getByRole('heading', { name: title })
    const collapsed = (await heading.boundingBox())?.height ?? 0
    await page.getByRole('button', { name: '展开完整标题' }).click()
    expect((await heading.boundingBox())?.height).toBeGreaterThan(collapsed)
    await page.getByRole('button', { name: '收起标题' }).click()
    await page.evaluate(() => {
      window.scrollTo(0, 0)
    })
  }
  const firstStep = page.getByRole('heading', { name: '首个验证步骤' })
  const source = page.getByRole('link', { name: '查看来源讨论' })
  await expect(firstStep).toBeVisible()
  const body = await firstStep.boundingBox()
  const reference = await source.boundingBox()
  expect(body?.y).toBeLessThan(900)
  expect(reference?.y).toBeGreaterThan(body?.y ?? 0)
  await expect(page.locator('.oc-prose pre')).toBeVisible()
  await expect(page.locator('.oc-prose table')).toBeVisible()
  await expectPageToFit(page)
  await page.getByRole('combobox', { name: '版本' }).click()
  await expect(page.getByRole('option', { name: /v1/ })).toBeVisible()
  await expectPageToFit(page)
})

test('section headings and global navigation stay aligned when page scrollbars appear', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await mockAuth(page)
  await page.route('**/api/forum/topic?*', (route) =>
    respond(route, { content: [], totalItems: 0, totalPages: 0 }),
  )
  await page.route('**/api/skill?*', (route) => respond(route, []))
  await page.route('**/api/forum/article?*', (route) =>
    respond(route, {
      content: Array.from({ length: 12 }, (_, i) => ({
        id: 'article-' + String(i),
        sourcePostId: null,
        topics: [],
        publishedVersion: {
          id: 'version-' + String(i),
          versionNo: 1,
          title: 'Article ' + String(i),
          abstract: 'A long enough knowledge list to require scrolling.',
        },
      })),
      totalItems: 12,
      totalPages: 1,
    }),
  )
  await page.goto('/skills')
  await signIn(page)
  await expect(
    page.getByRole('heading', { name: '这里还没有 Skill。' }),
  ).toBeVisible()
  const nav = page.getByRole('navigation', { name: '主导航' })
  const startNav = await nav.boundingBox()
  const startHeading = await page
    .getByRole('heading', { name: 'Skills', exact: true })
    .boundingBox()
  await nav.getByRole('link', { name: '文章' }).click()
  await expect(
    page.getByRole('list', { name: '文章结果' }).getByRole('listitem'),
  ).toHaveCount(12)
  expect(
    await page.evaluate(
      () => document.documentElement.scrollHeight > window.innerHeight,
    ),
  ).toBe(true)
  expect((await nav.boundingBox())?.x).toBeCloseTo(startNav?.x ?? -1)
  expect(
    (
      await page
        .getByRole('heading', { name: '文章', exact: true })
        .boundingBox()
    )?.x,
  ).toBeCloseTo(startHeading?.x ?? -1)
  expect(
    (
      await page
        .getByRole('heading', { name: '文章', exact: true })
        .boundingBox()
    )?.y,
  ).toBeCloseTo(startHeading?.y ?? -1)
})
