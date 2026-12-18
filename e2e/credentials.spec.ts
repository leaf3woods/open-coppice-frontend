import { expect, test } from '@playwright/test'
import { mockAuth, respond, signIn } from './support'

test('old team authorization links open account-level device authorization without issuing a legacy key', async ({
  page,
}) => {
  await mockAuth(page)
  await page.route('**/api/cli/devices/options', (route) => respond(route, []))
  await page.route('**/api/cli/devices', (route) => respond(route, []))
  const legacyRequests: string[] = []
  await page.route('**/access-key', (route) => {
    legacyRequests.push(route.request().method())
    return route.abort()
  })
  const agent = '/teams/old-team/agents/old-agent'
  await page.goto(agent + '/access')
  await signIn(page)
  for (const href of [null, '/teams/devices', agent + '#access']) {
    if (href) await page.goto(href)
    await expect(page).toHaveURL('/account/devices')
    await expect(page.getByRole('heading', { name: '设备授权' })).toBeVisible()
    await expect(page.getByRole('button', { name: '签发凭证' })).toHaveCount(0)
  }
  expect(legacyRequests).toEqual([])
})
