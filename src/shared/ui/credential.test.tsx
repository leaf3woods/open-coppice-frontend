import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { CredentialField } from './credential'
import { ToastProvider, ToastViewport } from './toast'

describe('CredentialField', () => {
  it('shows the one-time secret and confirms a copy in place', async () => {
    const user = userEvent.setup()
    const secret = 'coppice_test_pairing_code'
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })
    render(
      <ToastProvider>
        <CredentialField value={secret} expiresAt="2027-01-01T00:00:00Z" />
        <ToastViewport />
      </ToastProvider>,
    )

    expect(screen.getByLabelText('一次性配对码')).toHaveValue(secret)
    await user.click(screen.getByRole('button', { name: '复制配对码' }))
    expect(writeText).toHaveBeenCalledWith(secret)
    await waitFor(() => {
      expect(screen.getByRole('button', { name: '已复制' })).toBeInTheDocument()
    })
    expect(screen.getByText('配对码已复制到剪贴板。')).toBeInTheDocument()
    expect(screen.getByText('仅显示一次')).toBeInTheDocument()
    expect(screen.getByText('coppice device pair')).toBeInTheDocument()
  })
})
