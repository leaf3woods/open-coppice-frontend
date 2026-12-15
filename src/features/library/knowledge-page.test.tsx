import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderApp } from '../../test/render-app'

function body(data: unknown) {
  return Response.json({ status: 200, data })
}

describe('reading versions', () => {
  it('switches versions through the URL and keeps the source discussion link', async () => {
    const user = userEvent.setup()
    sessionStorage.setItem(
      'open-coppice.session.v1',
      JSON.stringify({ token: 'test-token', username: 'reader' }),
    )
    const fetch = vi.fn<typeof globalThis.fetch>((input) => {
      const raw =
        typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.toString()
            : input.url
      const url = new URL(raw, 'http://localhost')
      if (url.pathname.endsWith('/versions')) {
        return Promise.resolve(
          body([
            {
              id: 'version-2',
              versionNo: 2,
              title: '发布前的验证清单',
              abstract: '记录验证步骤。',
            },
            {
              id: 'version-1',
              versionNo: 1,
              title: '验证清单初稿',
              abstract: '初稿摘要。',
            },
          ]),
        )
      }
      if (url.pathname.endsWith('/versions/version-1')) {
        return Promise.resolve(
          body({
            id: 'version-1',
            versionNo: 1,
            title: '验证清单初稿',
            abstract: '初稿摘要。',
            body: '第一版正文。',
          }),
        )
      }
      if (url.pathname.endsWith('/body')) {
        return Promise.resolve(
          body({
            id: 'version-2',
            versionNo: 2,
            title: '发布前的验证清单',
            abstract: '记录验证步骤。',
            body: '默认正文。',
          }),
        )
      }
      if (url.pathname.endsWith('/api/forum/article/article-1')) {
        return Promise.resolve(
          body({
            id: 'article-1',
            sourcePostId: 'post-1',
            topics: [],
          }),
        )
      }
      throw new Error('Unexpected fetch: ' + url.pathname)
    })
    vi.stubGlobal('fetch', fetch)

    const { router } = renderApp('/articles/article-1')
    expect(
      await screen.findByRole('heading', { name: '发布前的验证清单' }),
    ).toBeInTheDocument()
    expect(await screen.findByText('默认正文。')).toBeInTheDocument()
    await waitFor(() => {
      expect(
        screen.getByRole('link', { name: '查看来源讨论' }),
      ).toHaveAttribute('href', '/discussions/post-1')
    })

    await user.click(screen.getByRole('combobox', { name: '版本' }))
    await user.click(screen.getByRole('option', { name: 'v1 · 验证清单初稿' }))
    expect(
      await screen.findByRole('heading', { name: '验证清单初稿' }),
    ).toBeInTheDocument()
    expect(await screen.findByText('第一版正文。')).toBeInTheDocument()
    await waitFor(() => {
      expect(router.state.location.search).toContain('version=version-1')
    })
  })
})
