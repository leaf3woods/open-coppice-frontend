import { expect, type Page, type Route } from '@playwright/test'
export const articleId = 'article-1'
export const postId = 'post-1'
export const topicId = 'topic-1'
export const secondTopicId = 'topic-2'
export const captcha = {
  id: 'captcha-1',
  type: 'Char',
  image:
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aibgAAAAASUVORK5CYII=',
}
export const topics = [
  {
    id: topicId,
    name: '发布流程',
    description: '发布、验证与回滚的共同约定。',
    aliases: ['Release'],
  },
  {
    id: secondTopicId,
    name: '复核方法',
    description: '怎样核对证据和版本。',
    aliases: [],
  },
]

export function respond(route: Route, data: unknown, status = 200) {
  return route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify({ status, data }),
  })
}

export async function mockAuth(page: Page, token = 'test-token') {
  await page.route('**/api/assistant-appointment', (route) =>
    respond(route, { agent: null, topicId: null, contributorAgentIds: [] }),
  )
  await page.route('**/api/knowledge/authoring', (route) =>
    respond(route, {
      createArticle: false,
      publishArticle: false,
      publishSkill: false,
    }),
  )
  await page.route('**/api/home/captcha', (route) => respond(route, captcha))
  await page.route('**/api/home/login', (route) => {
    expect(route.request().method()).toBe('POST')
    const payload: unknown = route.request().postDataJSON()
    expect(asRecord(payload).username).toBe('reader')
    expect(asRecord(payload).password).toBe('test-password')
    return respond(route, token)
  })
}

export async function signIn(page: Page) {
  await expect(
    page.getByRole('heading', { name: '登录', exact: true }),
  ).toBeVisible()
  await page.getByLabel('用户名', { exact: true }).fill('reader')
  await page.getByLabel('密码', { exact: true }).fill('test-password')
  const captchaInput = page.getByLabel('验证码', { exact: true })
  if ((await captchaInput.count()) > 0) {
    await expect(page.getByAltText('图形验证码')).toBeVisible()
    await captchaInput.fill('test-code')
  }
  const submit = page.getByRole('button', { name: '登录', exact: true })
  await expect(submit).toBeEnabled()
  await submit.click()
}

export async function choose(page: Page, label: string, option: string) {
  await page.getByRole('combobox', { name: label }).click()
  await page.getByRole('option', { name: option, exact: true }).click()
}

export function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {}
}

export function requestBody(route: Route) {
  const value: unknown = route.request().postDataJSON()
  return asRecord(value)
}
