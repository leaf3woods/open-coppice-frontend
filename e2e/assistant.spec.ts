import { expect, test } from '@playwright/test'
import { mockAuth, signIn, respond, requestBody } from './support'
import { mockGroupApi } from './group-api'

test('the owner appoints, replaces and releases an existing agent without replacing the workspace', async ({
  page,
}) => {
  await mockAuth(page)
  await mockGroupApi(page)
  const people = ['三木', '松木', '柏木'].map((name, i) => ({
    id: String(i + 1),
    name,
    isEnabled: true,
    profile: '',
    preferences: {},
  }))
  let agent: (typeof people)[number] | null = null
  let grants: string[] = []
  const data = () => ({ agent, topicId: 'work', contributorAgentIds: grants })
  await page.route('**/api/agent-group/agents', (route) =>
    respond(route, people),
  )
  await page.route('**/api/assistant-appointment', (route) => {
    if (route.request().method() === 'GET') return respond(route, data())
    expect(route.request().method()).toBe('PUT')
    agent = people.find((a) => a.id === requestBody(route).agentId) ?? null
    return respond(route, data())
  })
  await page.route('**/api/assistant-appointment/contributors', (route) => {
    grants = route.request().postDataJSON() as string[]
    return respond(route, data())
  })
  await page.goto('/groups')
  await signIn(page)
  await page.getByRole('link', { name: '我的智能体', exact: true }).click()
  await page.getByRole('link', { name: '个人助理' }).click()
  const choose = async (name: string, submit: string) => {
    await page.getByRole('combobox', { name: '委任人选' }).click()
    await page.getByRole('option', { name, exact: true }).click()
    await page.getByRole('button', { name: submit, exact: true }).click()
  }
  await choose('三木', '委任助理')
  await expect(
    page.getByRole('heading', { name: '三木', exact: true }),
  ).toBeVisible()
  await page.getByText('柏木', { exact: true }).click()
  await expect(page.getByRole('checkbox', { name: '柏木' })).toBeChecked()
  await page.getByRole('button', { name: '保存协作范围' }).click()
  await expect.poll(() => grants).toEqual(['3'])
  await choose('松木', '更换助理')
  await expect(
    page.getByRole('heading', { name: '松木', exact: true }),
  ).toBeVisible()
  await expect(
    page.getByRole('link', { name: /打开工作台讨论/ }),
  ).toHaveAttribute('href', '/discussions?topic=work')
  await choose('不委任助理', '解除委任')
  await expect(page.getByRole('heading', { name: '尚未委任' })).toBeVisible()
})
