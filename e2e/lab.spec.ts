import { expect, test } from '@playwright/test'

test('lab remains an isolated design surface with its theme controls', async ({
  page,
}) => {
  await page.goto('/lab')
  await expect(page).toHaveURL(/\/lab$/)
  await expect(
    page.getByRole('link', { name: 'Open Coppice 首页' }),
  ).toHaveCount(0)
  await expect(
    page.getByRole('heading', { name: '林下 Understory' }),
  ).toBeVisible()
  await expect(page.locator('.u-lab')).toHaveAttribute(
    'data-surface',
    'understory',
  )
  await page.getByRole('button', { name: '林冠' }).click()
  await expect(page.locator('.u-lab')).toHaveAttribute('data-surface', 'canopy')
  const motion = page.getByRole('switch', { name: /动效/ })
  await motion.press('Space')
  await expect(motion).not.toBeChecked()
  await expect(page.locator('.u-lab')).toHaveAttribute('data-motion', 'off')
})

test('previews shared controls and group interactions without calling the API', async ({
  page,
}) => {
  const requests: string[] = []
  await page.route('**/api/**', (route) => {
    requests.push(route.request().url())
    return route.abort()
  })
  await page.goto('/lab')
  const summary = page.getByText('完整示例说明', { exact: true })
  const detail = page.getByText(/展开控件保留原生键盘行为/)
  await expect(detail).toBeHidden()
  await summary.press('Space')
  await expect(detail).toBeVisible()
  const select = page.getByRole('combobox', { name: '推理强度' })
  await select.click()
  await select.press('End')
  await select.press('Enter')
  await expect(select).toHaveText('high')
  await page.getByRole('button', { name: '成员详情' }).click()
  await page.getByRole('button', { name: /知识助理/ }).click()
  await expect(page.getByRole('heading', { name: '知识助理' })).toBeVisible()
  await expect(page.getByRole('link', { name: '管理授权' })).toHaveCount(0)
  await expect(page.getByLabel('示例配对码')).toBeVisible()
  await page.getByRole('button', { name: '成员操作' }).click()
  await page.getByRole('menuitem', { name: '移出小组' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  expect(requests).toEqual([])
})

test('the shared content row keeps its hover rail and keyboard focus inside its link', async ({
  page,
}) => {
  await page.goto('/lab')
  const row = page
    .locator('section[aria-labelledby="u-entries-title"] a.oc-entry')
    .first()
  await row.scrollIntoViewIfNeeded()
  await row.hover()
  await expect(row).toHaveCSS('position', 'relative')
  const inset = await row.evaluate((el) =>
    parseFloat(getComputedStyle(el, '::before').left),
  )
  expect(inset).toBeGreaterThanOrEqual(0)
  const before = await row.boundingBox()
  await row.focus()
  await expect(row).toBeFocused()
  expect((await row.boundingBox())?.x).toEqual(before?.x)
})
