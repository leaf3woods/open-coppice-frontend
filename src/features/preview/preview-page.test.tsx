import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { renderApp } from '../../test/render-app'

test('preview searches, reads examples and clears an empty result without an API', async () => {
  const user = userEvent.setup()
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  renderApp('/components')
  const input = await screen.findByRole('searchbox')
  await user.type(input, '发布{Enter}')
  const entry = await screen.findByRole('link', { name: /发布前的检查清单/ })
  await user.click(entry)
  await screen.findByText(/适用于发布前的最终复核/)
  await user.click(screen.getByRole('button', { name: '返回搜索结果' }))
  const restored = await screen.findByRole('searchbox')
  expect(restored).toHaveValue('发布')
  await user.type(restored, '找不到的内容{Enter}')
  await user.click(await screen.findByRole('button', { name: '清除搜索' }))
  expect(await screen.findByRole('searchbox')).toHaveValue('')
  expect(fetch).not.toHaveBeenCalled()
})

test('preview allows copying only the example and resets private access after closing', async () => {
  const user = userEvent.setup()
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  renderApp('/components')
  const toggle = await screen.findByRole('switch')
  await user.click(toggle)
  await user.click(screen.getByRole('button', { name: '签发凭证' }))
  await user.click(screen.getByRole('button', { name: '确认签发' }))
  await user.click(await screen.findByRole('button', { name: '复制凭证' }))
  expect(await navigator.clipboard.readText()).toBe(
    'preview-only-not-a-credential',
  )
  await user.click(screen.getByRole('button', { name: '完成' }))
  expect(screen.queryByLabelText('新凭证')).not.toBeInTheDocument()
  expect(screen.getByRole('switch')).not.toBeChecked()
  expect(fetch).not.toHaveBeenCalled()
})
