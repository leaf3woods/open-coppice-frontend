import { test, expect } from '@playwright/test'
import { mockAuth, signIn, respond, requestBody } from './support'

test('assistant chat persists across refresh and prevents sending to a replacement', async ({
  page,
}) => {
  await mockAuth(page)
  let assistantId = 'a'
  let id = ''
  const updatedUtc = '2026-12-30T00:00:00Z'
  const summary = () => ({
    id,
    title: '记住三阶段计划',
    assistantId: 'a',
    assistantName: '三木',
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
        assistantId: 'a',
        body: '记住三阶段计划',
      })
      id = url.pathname.split('/')[3] ?? ''
      return respond(route, view())
    }
    if (url.pathname.endsWith('/conversations'))
      return respond(route, {
        assistantId,
        assistantName: '三木',
        canSend: true,
        items: { content: id ? [summary()] : [], totalPages: 1 },
      })
    return respond(route, view())
  })
  await page.goto('/conversations')
  await signIn(page)
  await page.getByLabel('发给三木').fill('记住三阶段计划')
  await page.getByRole('button', { name: '发送' }).click()
  await expect(page.getByText('先让成员能够工作。')).toBeVisible()
  await expect(page).toHaveURL(/conversations\/.+/)
  assistantId = 'b'
  await page.reload()
  await expect(page.getByText('先让成员能够工作。')).toBeVisible()
  await expect(page.getByText(/助理已换任/)).toBeVisible()
  await expect(page.getByRole('button', { name: '发送' })).toHaveCount(0)
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth))
})
