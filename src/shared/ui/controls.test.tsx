import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './button'
import { SearchField } from './search-field'
import { SelectField } from './select-field'

describe('Understory controls', () => {
  it('submits a trimmed search and clears through the quiet action', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()
    const onClear = vi.fn()
    render(
      <SearchField
        label="搜索文章"
        submitLabel="搜索文章"
        initialValue="旧词"
        clearSubmits
        onSearch={onSearch}
        onClear={onClear}
      />,
    )

    const input = screen.getByRole('searchbox', { name: '搜索文章' })
    await user.clear(input)
    await user.type(input, '  发布  ')
    await user.keyboard('{Enter}')
    expect(onSearch).toHaveBeenCalledWith('发布')

    await user.click(screen.getByRole('button', { name: '清除' }))
    expect(onClear).toHaveBeenCalledTimes(1)
    expect(input).toHaveValue('')
  })

  it('keeps loading buttons busy and uses a keyboard listbox', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <>
        <Button loading>保存偏好</Button>
        <SelectField
          id="reasoning"
          label="推理强度"
          value="low"
          onChange={onChange}
          options={[
            { value: 'low', label: 'low' },
            { value: 'medium', label: 'medium' },
            { value: 'high', label: 'high' },
          ]}
        />
      </>,
    )

    const button = screen.getByRole('button', { name: '保存偏好' })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')

    const trigger = screen.getByRole('combobox', { name: '推理强度' })
    await user.click(trigger)
    await user.keyboard('{ArrowDown}{Enter}')
    expect(onChange).toHaveBeenCalledWith('medium')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })
})
