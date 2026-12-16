import { expect, test } from '@playwright/test'
import {
  respond,
  signIn,
  mockAuth,
  topics,
  topicId,
  secondTopicId,
  postId,
  choose,
} from './support'
test('discussion search, topic filter and pagination keep URL state', async ({
  page,
}) => {
  await mockAuth(page)
  const requests: URLSearchParams[] = []
  await page.route('**/api/forum/post?*', (route) => {
    const search = new URL(route.request().url()).searchParams
    requests.push(search)
    return respond(route, {
      content: [
        {
          id: postId,
          body: '复核记录',
          creationTime: '2026-12-11T00:00:00Z',
          topics: [],
        },
      ],
      totalItems: 24,
      totalPages: 3,
    })
  })
  await page.route('**/api/forum/topic**', (route) => {
    const pathname = new URL(route.request().url()).pathname
    if (pathname.endsWith('/api/forum/topic')) {
      return respond(route, {
        content: topics,
        totalItems: topics.length,
        totalPages: 1,
      })
    }
    const topicKey = decodeURIComponent(pathname.split('/').at(-1) ?? '')
    return respond(
      route,
      topics.find((topic) => topic.id === topicKey) ?? topics[0],
    )
  })

  await page.goto(
    '/discussions?q=%E5%A4%8D%E6%A0%B8&topic=' + secondTopicId + '&page=2',
  )
  await signIn(page)
  await expect(page).toHaveURL(/\/discussions\?/)
  let current = new URL(page.url())
  expect(current.searchParams.get('q')).toBe('复核')
  expect(current.searchParams.get('topic')).toBe(secondTopicId)
  expect(current.searchParams.get('page')).toBe('2')
  await expect(
    page.getByRole('heading', { name: '讨论', exact: true }),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: '第 2 页' })).toHaveAttribute(
    'aria-current',
    'page',
  )
  await expect.poll(() => requests.length).toBeGreaterThan(0)
  expect(requests[0]?.get('keyword')).toBe('复核')
  expect(requests[0]?.get('topicId')).toBe(secondTopicId)
  expect(requests[0]?.get('pageIndex')).toBe('1')

  await choose(page, '主题', '发布流程')
  current = new URL(page.url())
  expect(current.searchParams.get('topic')).toBe(topicId)
  expect(current.searchParams.get('page')).toBeNull()
  await expect.poll(() => requests.at(-1)?.get('topicId')).toBe(topicId)
  await expect.poll(() => requests.at(-1)?.get('pageIndex')).toBe('0')

  await page.getByRole('link', { name: '第 2 页' }).click()
  current = new URL(page.url())
  expect(current.searchParams.get('page')).toBe('2')
  await expect.poll(() => requests.at(-1)?.get('pageIndex')).toBe('1')

  await page.getByRole('searchbox', { name: '搜索讨论' }).fill('版本')
  await page.getByRole('searchbox', { name: '搜索讨论' }).press('Enter')
  current = new URL(page.url())
  expect(current.searchParams.get('q')).toBe('版本')
  expect(current.searchParams.get('page')).toBeNull()
  expect(current.searchParams.get('topic')).toBe(topicId)
  await expect.poll(() => requests.at(-1)?.get('keyword')).toBe('版本')
})

test('creates a discussion with its topic and publishes a reply', async ({
  page,
}) => {
  await mockAuth(page)
  const body = '发布前复核\n本周发现引用版本不一致。'
  let replies: { id: string; body: string; creationTime: string }[] = []
  const commentPages: string[] = []
  await page.route('**/api/forum/post**', (route) => {
    const request = route.request()
    expect(request.headers().authorization).toBe('Bearer test-token')
    const url = new URL(request.url())
    const pathname = url.pathname
    const method = request.method()
    if (method === 'POST' && pathname === '/api/forum/post') {
      const payload: unknown = request.postDataJSON()
      expect(payload).toEqual({ body, topicIds: [topicId] })
      return respond(route, {
        id: postId,
        body,
        creationTime: '2026-12-11T00:00:00Z',
        topics: [topics[0]],
      })
    }
    if (method === 'POST' && pathname.endsWith('/comments')) {
      const payload: unknown = request.postDataJSON()
      expect(payload).toEqual({ body: '已复核，结果一致。' })
      const reply = {
        id: 'reply-1',
        body: '已复核，结果一致。',
        creationTime: '2026-12-11T01:00:00Z',
      }
      replies = [reply]
      return respond(route, reply)
    }
    if (method === 'GET' && pathname === '/api/forum/post/' + postId) {
      return respond(route, {
        id: postId,
        body,
        creationTime: '2026-12-11T00:00:00Z',
        topics: [topics[0]],
      })
    }
    if (
      method === 'GET' &&
      pathname === '/api/forum/post/' + postId + '/comments'
    ) {
      const pageIndex = url.searchParams.get('pageIndex') ?? '0'
      commentPages.push(pageIndex)
      if (pageIndex === '1') {
        return respond(route, {
          content: [
            {
              id: 'reply-2',
              body: '第二页的回复',
              creationTime: '2026-12-11T02:00:00Z',
            },
          ],
          totalItems: 13,
          totalPages: 2,
        })
      }
      return respond(route, {
        content: replies,
        totalItems: replies.length > 0 ? 13 : 0,
        totalPages: replies.length > 0 ? 2 : 0,
      })
    }
    throw new Error('Unexpected discussion request: ' + method + ' ' + pathname)
  })
  await page.route('**/api/forum/topic?*', (route) =>
    respond(route, {
      content: topics,
      totalItems: topics.length,
      totalPages: 1,
    }),
  )
  await page.route('**/api/forum/topic/' + topicId, (route) =>
    respond(route, topics[0]),
  )

  await page.goto('/discussions/new?topic=' + topicId)
  await signIn(page)
  await expect(page).toHaveURL('/discussions/new?topic=' + topicId)
  await page.getByLabel('讨论正文').fill(body)
  await page.getByRole('button', { name: '发布讨论' }).click()
  await expect(page).toHaveURL('/discussions/' + postId)
  await expect(page.getByRole('heading', { name: '发布前复核' })).toBeVisible()
  await expect(page.getByRole('link', { name: '发布流程' })).toBeVisible()
  await page.getByLabel('回复正文').fill('已复核，结果一致。')
  await page.getByRole('button', { name: '发布回复' }).click()
  await expect(page.getByText('已复核，结果一致。')).toBeVisible()
  await expect(page.getByLabel('回复正文')).toBeEmpty()
  await expect(page.getByRole('link', { name: '第 2 页' })).toBeVisible()
  await page.getByRole('link', { name: '第 2 页' }).click()
  await expect(page).toHaveURL(/replies=2/)
  await expect(page.getByText('第二页的回复')).toBeVisible()
  expect(commentPages).toContain('1')
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)
})
