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
  await page
    .getByRole('group', { name: '预览表面' })
    .getByRole('button', { name: '林冠' })
    .click()
  await expect(page.locator('.u-lab')).toHaveAttribute('data-surface', 'canopy')
  const system = page
    .getByRole('group', { name: '预览表面' })
    .getByRole('button', { name: '林间（跟随系统）' })
  await page.emulateMedia({ colorScheme: 'dark' })
  await system.press('Space')
  await expect(system).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.u-lab')).toHaveAttribute(
    'data-surface',
    'understory',
  )
  await page.emulateMedia({ colorScheme: 'light' })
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
  const twoWay = page.getByRole('group', { name: '双段切换示例' })
  await expect(twoWay.getByRole('button')).toHaveCount(2)
  await twoWay.getByRole('button', { name: '林冠' }).click()
  await expect(twoWay.getByRole('button', { name: '林冠' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  const iconSwitch = page.getByRole('group', { name: '图标分段切换示例' })
  const night = iconSwitch.getByRole('button', { name: '夜间' })
  await expect(night).toHaveText('')
  await night.click()
  await expect(night).toHaveAttribute('aria-pressed', 'true')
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

test('Lab tabs share the damped underline and follow keyboard selection', async ({
  page,
}) => {
  await page.goto('/lab')
  const tabs = page.getByRole('tablist', { name: '小组视图' })
  const indicator = tabs.locator('.oc-sliding-indicator')
  await expect(indicator).toHaveCount(1)
  await expect(indicator).toHaveCSS('transition-duration', /0\.34s/)
  await tabs.getByRole('tab', { name: '小组' }).press('End')
  const runs = tabs.getByRole('tab', { name: '运行记录' })
  await expect(runs).toHaveAttribute('aria-selected', 'true')
  await expect(runs).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await expect
    .poll(async () => {
      const line = await indicator.boundingBox()
      const item = await runs.boundingBox()
      return line && item
        ? Math.abs(line.x - item.x) + Math.abs(line.width - item.width)
        : 100
    })
    .toBeLessThan(2)
  await page.getByRole('switch', { name: /动效/ }).press('Space')
  await expect(indicator).toHaveCSS('transition-duration', '0s')
})

test('Lab tree independently expands and selects nested links', async ({
  page,
}) => {
  await page.goto('/lab')
  const tree = page.getByRole('navigation', { name: '示例多级菜单' })
  const selected = tree.getByRole('link', { name: '协作工具' })
  await expect(selected).toHaveAttribute('aria-current', 'page')
  await expect(selected).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  const selectedArrow = tree.getByRole('button', { name: '收起 协作工具' })
  const selectedColor = await selected.evaluate(
    (el) => getComputedStyle(el).color,
  )
  await expect(selectedArrow).toHaveCSS('color', selectedColor)
  expect(
    await selected.evaluate((el) => getComputedStyle(el, '::after').content),
  ).toBe('none')
  const workflow = tree.getByRole('link', { name: '工作流程' })
  await expect(workflow).toBeVisible()
  await tree.getByRole('button', { name: '收起 协作工具' }).click()
  await expect(workflow).toHaveCount(0)
  await expect(selected).toHaveAttribute('aria-current', 'page')
  await tree.getByRole('button', { name: '展开 协作工具' }).press('Space')
  await expect(workflow).toBeVisible()
  await workflow.click()
  await expect(workflow).toHaveAttribute('aria-current', 'page')
  expect(await tree.locator('a[aria-current="page"]').count()).toBe(1)
  const leafColor = () =>
    workflow.evaluate((el) => {
      const node = el.parentElement?.querySelector('.oc-tree-nav__leaf')
      if (!node) throw new Error('Tree leaf marker missing')
      return getComputedStyle(node, '::before').backgroundColor
    })
  await expect.poll(leafColor).toBe(selectedColor)
  await expect(selectedArrow).not.toHaveCSS('color', selectedColor)
  expect(
    await workflow.evaluate((el) => getComputedStyle(el, '::after').content),
  ).toBe('none')
  const parent = await selected.boundingBox()
  const child = await workflow.boundingBox()
  expect(child?.x ?? 0).toBeGreaterThan(parent?.x ?? 0)
})
