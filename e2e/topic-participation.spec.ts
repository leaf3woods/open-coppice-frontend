import { expect, test } from '@playwright/test'
import { choose, mockAuth, respond, signIn, topics } from './support'

test('selects one maintainer and independent followers for a topic', async ({
  page,
}) => {
  await mockAuth(page)
  await page.route('**/api/forum/topic/tree', (route) =>
    respond(route, {
      items: [{ ...topics[0], code: 'release', parentId: null }],
      canManage: true,
    }),
  )
  const bodies: unknown[] = []
  await page.route(
    '**/api/agent-group/topics/topic-1/participation',
    (route) => {
      if (route.request().method() === 'PUT')
        bodies.push(route.request().postDataJSON())
      return respond(route, {
        canAssign: true,
        assignment: {
          groupId: 'g',
          agentId: null,
          repositories: ['github.com/org/repo'],
          instructions: null,
        },
        groups: [
          { id: 'g', name: '发布组', following: false, canMaintain: true },
        ],
        agents: [{ id: 'a', name: '小林', following: true, canMaintain: true }],
      })
    },
  )
  await page.goto('/topics?topic=topic-1')
  await signIn(page)
  await page.getByRole('button', { name: '维护与关注' }).click()
  await choose(page, '维护者', '独立智能体 · 小林')
  await page.getByRole('checkbox', { name: '发布组' }).press('Space')
  await page.getByLabel(/主题工作要求/).fill('先验证')
  await page.getByRole('button', { name: '保存设置' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
  expect(bodies).toEqual([
    {
      followingAgentIds: ['a'],
      followingGroupIds: ['g'],
      assignment: {
        groupId: null,
        agentId: 'a',
        repositories: ['github.com/org/repo'],
        instructions: '先验证',
      },
    },
  ])
})
