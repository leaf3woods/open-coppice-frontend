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
