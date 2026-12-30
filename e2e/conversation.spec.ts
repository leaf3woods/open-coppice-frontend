import { test, expect } from '@playwright/test'
import { mockAuth, signIn, respond, requestBody } from './support'

test('assistant chat persists across refresh and prevents sending to a replacement', async ({
  page,
}) => {
  await mockAuth(page)
  let agentId = 'a'
  let id = ''
  const updatedUtc = '2026-12-30T00:00:00Z'
  const summary = () => ({
    id,
    title: '记住三阶段计划',
    agentId: 'a',
    agentName: '三木',
    isDirect: false,
    updatedUtc,
  })
  const view = () => ({
    conversation: summary(),
    revision: 2,
    busy: false,
    interrupted: false,
    messages: [
      {
        position: 1,
        role: 'user',
        body: '记住三阶段计划',
        sentUtc: updatedUtc,
      },
      {
        position: 2,
        role: 'assistant',
        body: '先让成员能够工作。',
        sentUtc: updatedUtc,
      },
    ],
  })
  await page.route('**/api/conversations**', (route) => {
    const url = new URL(route.request().url())
    if (url.pathname.endsWith('/messages')) {
      expect(requestBody(route)).toMatchObject({
        revision: 0,
        agentId: 'a',
        isDirect: false,
        body: '记住三阶段计划',
      })
      id = url.pathname.split('/')[3] ?? ''
      return respond(route, view())
    }
    if (url.pathname.endsWith('/conversations')) {
      // After replacement the old assistant is still an active ordinary member.
      const selected = url.searchParams.get('agentId') ?? agentId
      return respond(route, {
        agentId: selected,
        agentName: '三木',
        isDirect: selected !== agentId,
        canSend: true,
        items: { content: id ? [summary()] : [], totalPages: 1 },
      })
    }
    return respond(route, view())
  })
  await page.goto('/conversations')
  await signIn(page)
  await page.getByLabel('发给三木').fill('记住三阶段计划')
  await page.getByRole('button', { name: '发送' }).click()
  await expect(page.getByText('先让成员能够工作。')).toBeVisible()
  await expect(page).toHaveURL(/conversations\/.+/)
  agentId = 'b'
  await page.reload()
  await expect(page.getByText('先让成员能够工作。')).toBeVisible()
  await expect(page.getByText(/助理已换任/)).toBeVisible()
  await expect(page.getByRole('button', { name: '发送' })).toHaveCount(0)
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth))
})

test('search and review a handoff before opening a separate conversation', async ({
  page,
}) => {
  await mockAuth(page)
  const updatedUtc = '2026-12-30T00:00:00Z'
  const summary = {
    id: 'old',
    title: '阶段计划',
    agentId: 'a',
    agentName: '三木',
    isDirect: false,
    updatedUtc,
  }
  let created = ''
  await page.route('**/api/conversations**', (route) => {
    const url = new URL(route.request().url())
    if (url.pathname.endsWith('/conversations'))
      return respond(route, {
        agentId: 'a',
        agentName: '三木',
        isDirect: false,
        canSend: true,
        items: {
          content: url.searchParams.get('keyword') === '阶段' ? [summary] : [],
          totalPages: 1,
        },
      })
    if (url.pathname.endsWith('/messages')) {
      expect(requestBody(route)).toMatchObject({
        revision: 0,
        context: '只讨论第一阶段',
        body: '继续',
      })
      created = url.pathname.split('/')[3] ?? ''
      expect(created).not.toBe('old')
    }
    return respond(route, {
      conversation: { ...summary, id: created || 'old' },
      revision: 3,
      busy: false,
      interrupted: false,
      messages: [
        {
          position: 1,
          role: 'context',
          body: '长期目标是自主演化',
          sentUtc: updatedUtc,
        },
        { position: 2, role: 'user', body: '三个阶段', sentUtc: updatedUtc },
        {
          position: 3,
          role: 'assistant',
          body: created ? '继续第一阶段' : '先做对话',
          sentUtc: updatedUtc,
        },
      ],
    })
  })
  await page.goto('/conversations')
  await signIn(page)
  await page.getByLabel('查找历史消息').fill('阶段')
  await page.getByRole('button', { name: '搜索', exact: true }).click()
  await page.getByRole('link', { name: /阶段计划/ }).click()
  await page.getByRole('link', { name: /带着背景/ }).click()
  const context = page.getByRole('textbox', { name: /接续背景/ })
  await expect(context).toHaveValue(/长期目标是自主演化/)
  await expect(context).toHaveValue(/近期原始消息/)
  await expect(context).toHaveValue(/先做对话/)
  await context.fill('只讨论第一阶段')
  await page.getByLabel('发给三木').fill('继续')
  await page.getByRole('button', { name: '发送' }).click()
  await expect(page.getByText('继续第一阶段')).toBeVisible()
})
