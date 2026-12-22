import { expect, test } from '@playwright/test'
import { mockAuth, signIn, respond, requestBody } from './support'
import { mockGroupApi } from './group-api'

test('personal assistant can be created and edited without a group and previews the saved profile', async ({
  page,
}) => {
  await mockAuth(page)
  await mockGroupApi(page)
  let agent: Record<string, unknown> | null = null
  let previews = 0
  await page.route('**/api/personal-assistant', (route) => {
    const method = route.request().method()
    if (method === 'POST')
      agent = {
        id: 'assistant',
        name: '三木',
        profile: '整理思路',
        preferences: { preferredLanguage: 'zh-CN' },
        isEnabled: true,
      }
    if (method === 'PUT') {
      const body = requestBody(route)
      expect(body.preferences).toMatchObject({
        model: 'demo',
        workingStyle: '先说结论',
      })
      agent = { ...agent, ...body }
    }
    return respond(route, { agent })
  })
  await page.route('**/api/personal-assistant/prompt', (route) => {
    previews++
    return respond(route, 'assistant · 先说结论')
  })
  await page.goto('/groups')
  await signIn(page)
  await page.getByRole('link', { name: '我的智能体', exact: true }).click()
  await page.getByRole('link', { name: '个人助理' }).click()
  await page.getByRole('button', { name: '创建个人助理' }).click()
  await expect(page.getByRole('heading', { name: '三木' })).toBeVisible()
  await page.getByRole('button', { name: '编辑助理' }).click()
  await page.getByLabel('显示名称').fill('松木')
  await page.getByLabel(/^模型/).fill('demo')
  await page.getByLabel(/^工作风格/).fill('先说结论')
  await page.getByRole('button', { name: '保存智能体' }).click()
  await expect(page.getByRole('heading', { name: '松木' })).toBeVisible()
  await page.reload()
  await expect(page.getByText('demo', { exact: true })).toBeVisible()
  expect(previews).toBe(0)
  await page.getByRole('button', { name: '预览提示词' }).click()
  await expect(page.getByRole('dialog')).toContainText('assistant · 先说结论')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})
