import {
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '../../shared/ui/toast'
import { SessionProvider } from '../session/session-provider'
import { AgentAccessPanel } from './agent-access'

function renderPanel() {
  const client = new QueryClient()
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <SessionProvider>
          <ToastProvider>
            <AgentAccessPanel
              teamId="team"
              agentId="agent"
              name="助理"
              token="test"
              enabled
              leader
            />
          </ToastProvider>
        </SessionProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return client
}

describe('agent key lifecycle', () => {
  it('discards the secret from the mutation cache after completion', async () => {
    const user = userEvent.setup()
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        Response.json({
          status: 200,
          data: {
            agentId: 'agent',
            key: 'example-key',
            includePrivate: false,
            allowRecruitment: false,
            expiresAt: '2030-01-01T00:00:00Z',
          },
        }),
      ),
    )
    const client = renderPanel()
    await user.click(screen.getByRole('button', { name: '签发凭证' }))
    await user.click(screen.getByRole('button', { name: '确认签发' }))
    expect(await screen.findByLabelText('新凭证')).toHaveValue('example-key')
    expect(screen.getByText('只读')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '完成' }))
    expect(screen.queryByLabelText('新凭证')).toBeNull()
    await waitFor(() => {
      expect(client.getMutationCache().getAll()).toHaveLength(0)
    })
  })

  it.each(['签发', '撤销'])(
    'does not queue an offline %s operation',
    async (action) => {
      const user = userEvent.setup()
      const fetch = vi.fn().mockRejectedValue(new Error('offline'))
      vi.stubGlobal('fetch', fetch)
      const client = renderPanel()
      onlineManager.setOnline(false)
      try {
        await user.click(screen.getByRole('button', { name: action + '凭证' }))
        await user.click(screen.getByRole('button', { name: '确认' + action }))
        expect(await screen.findByText(/网络连接失败/)).toBeInTheDocument()
        expect(client.isMutating()).toBe(0)
        expect(fetch).toHaveBeenCalledTimes(1)
      } finally {
        onlineManager.setOnline(true)
      }
    },
  )
})
