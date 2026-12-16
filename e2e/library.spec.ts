import { expect, test } from '@playwright/test'
import { respond, signIn, mockAuth, topics, postId, articleId } from './support'
test('homepage search resumes after login and an article version survives refresh', async ({
  page,
}) => {
  await mockAuth(page)
  const title = '发布前的验证清单'
  await page.route('**/api/forum/article?*', (route) => {
    expect(route.request().headers().authorization).toBe('Bearer test-token')
    const search = new URL(route.request().url()).searchParams
    expect(search.get('keyword')).toBe('发布')
    expect(search.get('pageIndex')).toBe('0')
    return respond(route, {
      content: [
        {
          id: articleId,
          sourcePostId: postId,
          topics: [topics[0]],
          publishedVersion: {
            id: 'version-2',
            versionNo: 2,
            title,
            abstract: '记录必要的验证步骤。',
          },
        },
      ],
      totalItems: 1,
      totalPages: 1,
    })
  })
  await page.route('**/api/forum/article/' + articleId, (route) =>
    respond(route, {
      id: articleId,
      sourcePostId: postId,
      topics: [topics[0]],
    }),
  )
  await page.route('**/api/forum/article/' + articleId + '/versions', (route) =>
    respond(route, [
      {
        id: 'version-2',
        versionNo: 2,
        title,
        abstract: '记录必要的验证步骤。',
      },
      {
        id: 'version-1',
        versionNo: 1,
        title: '验证清单初稿',
        abstract: '记录测试结果。',
      },
    ]),
  )
  await page.route('**/api/forum/article/' + articleId + '/body', (route) =>
    respond(route, {
      id: 'version-2',
      versionNo: 2,
      title,
      abstract: '记录必要的验证步骤。',
      body: '明确测试条件。',
    }),
  )
  await page.route(
    '**/api/forum/article/' + articleId + '/versions/version-1',
    (route) =>
      respond(route, {
        id: 'version-1',
        versionNo: 1,
        title: '验证清单初稿',
        abstract: '记录测试结果。',
        body: '记录测试结果。',
      }),
  )

  await page.goto('/')
  await expect(
    page.getByRole('heading', { name: /把讨论养成知识/ }),
  ).toBeVisible()
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)

  await page.getByRole('searchbox', { name: '搜索文章' }).fill('发布')
  await page.getByRole('button', { name: '搜索文章' }).click()
  await expect(page).toHaveURL(/\/login\?next=/)
  await signIn(page)
  await expect(page).toHaveURL(/\/articles\?q=/)
  await page.getByRole('link', { name: new RegExp(title) }).click()
  await expect(page).toHaveURL('/articles/' + articleId)
  await expect(page.getByText('明确测试条件。')).toBeVisible()
  await page.getByRole('combobox', { name: '版本' }).click()
  await page.getByRole('option', { name: /v1/ }).click()
  await expect(page).toHaveURL(/version=version-1/)
  await expect(page.locator('.oc-prose')).toContainText('记录测试结果。')
  await page.reload()
  await expect(
    page.getByRole('heading', { name: '验证清单初稿' }),
  ).toBeVisible()
  await expect(
    page.getByRole('link', { name: '查看来源讨论' }),
  ).toHaveAttribute('href', '/discussions/' + postId)
})

test('reads a Skill title from the requested version without querying a list', async ({
  page,
}) => {
  await mockAuth(page)
  const lists: string[] = []
  await page.route('**/api/skill?*', (route) => {
    lists.push(route.request().url())
    return respond(route, [])
  })
  await page.route('**/api/skill/late/versions', (route) => respond(route, []))
  await page.route('**/api/skill/late/body', (route) =>
    respond(route, {
      id: 'v1',
      skillTitle: '验证版本',
      versionNo: 1,
      appliesWhen: '发布前',
      body: '核对目标版本。',
    }),
  )
  await page.goto('/skills/late')
  await signIn(page)
  await expect(page.getByRole('heading', { name: '验证版本' })).toBeVisible()
  expect(lists).toEqual([])
})
