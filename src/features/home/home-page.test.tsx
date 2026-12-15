import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderApp } from '../../test/render-app'

describe('home search', () => {
  it('sends visitors to article search and then asks them to sign in', async () => {
    const user = userEvent.setup()
    const { router } = renderApp('/')

    await user.type(screen.getByRole('searchbox', { name: '搜索文章' }), '发布')
    await user.click(screen.getByRole('button', { name: '搜索文章' }))

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/login')
    })
    const next = new URLSearchParams(router.state.location.search).get('next')
    expect(decodeURIComponent(next ?? '')).toBe('/articles?q=发布')
    expect(
      await screen.findByRole('heading', { name: '登录' }),
    ).toBeInTheDocument()
  })
})
