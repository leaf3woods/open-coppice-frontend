import { expect, test } from '@playwright/test'

test('lab is the only surface and keeps its theme controls', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/lab$/)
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
