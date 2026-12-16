import { expect, test } from '@playwright/test'
import { signIn, mockAuth, choose } from './support'
import { teamId, agentId, mockTeamApi } from './team-api'
test('agent credentials require confirmation, stay out of storage, copy, and can be revoked', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await mockAuth(page)
  const teamApi = await mockTeamApi(page, {
    team: {
      id: teamId,
      name: 'open-coppice 小组',
      description: '维护发布流程。',
      workspace: 'release',
      leaderAgentId: agentId,
    },
    agents: [
      {
        id: agentId,
        name: '知识助理',
        isEnabled: true,
        description: '查找资料，复核来源。',
        preferences: {
          model: 'custom',
          reasoningEffort: 'high',
          preferredLanguage: 'zh-CN',
          responseDetail: 2,
        },
      },
    ],
  })
  const agentUrl = '/teams/' + teamId + '/agents/' + agentId
  await page.goto(agentUrl)
  await signIn(page)
  await expect(page).toHaveURL(agentUrl)
  await expect(page.getByText('查找资料，复核来源。')).toBeVisible()
  await expect(page.getByRole('heading', { name: '智能体授权' })).toBeVisible()

  const recruit = page.getByRole('switch', {
    name: /允许队长招募成员/,
  })
  const scope = page.getByRole('switch', { name: /允许读取私人内容/ })
  await expect(recruit).not.toBeChecked()
  await expect(scope).not.toBeChecked()
  await page.locator('label.oc-switch', { hasText: '允许队长招募成员' }).click()
  await page.locator('label.oc-switch', { hasText: '允许读取私人内容' }).click()
  await choose(page, '有效期', '7 天')
  await expect(recruit).toBeChecked()
  await expect(scope).toBeChecked()

  await page.getByRole('button', { name: '签发凭证' }).click()
  let dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('签发后旧凭证立即失效')
  await dialog.getByRole('button', { name: '取消' }).click()
  await expect(dialog).toBeHidden()
  expect(teamApi.calls.issueBodies).toHaveLength(0)
  await page.getByRole('button', { name: '签发凭证' }).click()
  await page.getByRole('button', { name: '确认签发' }).click()
  await expect(page.getByLabel('新凭证')).toHaveValue(teamApi.secret)
  await expect(page.getByText('可招募成员', { exact: true })).toBeVisible()
  expect(teamApi.calls.issueBodies).toEqual([
    {
      lifetimeHours: 168,
      allowRecruitment: true,
      includePrivate: true,
    },
  ])
  expect(
    await page.evaluate(() =>
      JSON.stringify([sessionStorage, localStorage, location.href]),
    ),
  ).not.toContain(teamApi.secret)

  await page.getByRole('button', { name: '复制凭证' }).click()
  await expect(page.getByRole('button', { name: '已复制' })).toBeVisible()
  await expect(page.getByText('凭证已复制到剪贴板。')).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    teamApi.secret,
  )
  await page.getByRole('button', { name: '完成' }).click()
  await expect(page.getByLabel('新凭证')).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('heading', { name: '智能体授权' })).toBeVisible()
  await page.getByRole('button', { name: '撤销凭证' }).click()
  dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: '取消' }).click()
  await expect(dialog).toBeHidden()
  expect(teamApi.calls.revokes).toBe(0)
  await page.getByRole('button', { name: '撤销凭证' }).click()
  await page.getByRole('button', { name: '确认撤销' }).click()
  await expect(page.getByRole('heading', { name: '授权已撤销' })).toBeVisible()
  expect(teamApi.calls.revokes).toBe(1)
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)
})
