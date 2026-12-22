import { test, expect } from '@playwright/test'
import { mockGroupApi, groupId } from './group-api'
import { mockAuth, signIn } from './support'

test('workspace dialogs have room for long content without clipping controls', async ({
  page,
}, info) => {
  for (const width of info.project.name === 'chromium'
    ? [1440, 1024, 768]
    : [390]) {
    await page.setViewportSize({ width, height: 820 })
    await mockAuth(page)
    await mockGroupApi(page, {
      group: {
        id: groupId,
        name: '林间试验组',
        description:
          '从运行记录核对发布条件，把可复用的验证方法沉淀为小组知识。',
        workspace: 'projects/' + 'open-coppice/'.repeat(14),
        leaderAgentId: 'agent-1',
      },
      agents: [
        {
          id: 'agent-1',
          name: '林间协调员',
          isEnabled: true,
          profile: '核对小组里的方法与证据，协调发布前后的检查。',
          preferences: { preferredLanguage: 'zh-CN' },
        },
        {
          id: 'agent-2',
          name: '发布复核员',
          isEnabled: true,
          profile: '独立复核运行记录。',
          preferences: {},
        },
      ],
    })
    await page.goto('/groups')
    if (width === 1440 || width === 390) await signIn(page)
    const card = page.locator('#group-' + groupId)
    await card.getByRole('button', { name: '成员详情' }).click()
    await expect(card.getByRole('list', { name: '小组成员' })).toBeVisible()
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(1)
    await page.mouse.move(0, 0)
    if (width === 1440 || width === 390)
      await page.screenshot({
        fullPage: true,
        animations: 'disabled',
        path: info.outputPath('group-' + String(width) + '.png'),
      })
    for (const label of ['编辑小组', '添加成员']) {
      await card.getByRole('button', { name: label, exact: true }).click()
      const dialog = page.getByRole('dialog')
      await expect(dialog).toBeVisible()
      expect(
        await dialog.evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThanOrEqual(1)
      if (width > 640)
        expect((await dialog.boundingBox())?.width).toBeGreaterThan(600)
      if (width === 1024 || width === 390)
        await dialog.screenshot({
          path: info.outputPath(
            'dialog-' + label + '-' + String(width) + '.png',
          ),
        })
      await page.keyboard.press('Escape')
    }
  }
})
