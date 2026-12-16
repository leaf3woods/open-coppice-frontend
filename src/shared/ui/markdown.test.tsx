import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Markdown } from './markdown'

describe('Markdown reading body', () => {
  it.each(['# ', '- ', '1. ', '```ts title=example'])(
    'keeps incomplete markers as text (%s)',
    (marker) => {
      const { container } = render(<Markdown source={marker + '\n正文'} />)
      expect(container.textContent).toBe(marker.trim() + '正文')
    },
  )

  it('renders headings, lists, tables and code without HTML injection', () => {
    const { container } = render(
      <Markdown
        source={[
          '## 核对清单',
          '',
          '保留 **证据** 与 `版本`。',
          '',
          '- 版本范围',
          '- 回滚步骤',
          '',
          '| 检查项 | 证据 |',
          '| --- | --- |',
          '| 发布版本 | v2 |',
          '',
          '```bash',
          'coppice article search',
          '```',
          '',
          '<script>alert(1)</script>',
        ].join('\n')}
      />,
    )

    expect(
      screen.getByRole('heading', { level: 2, name: '核对清单' }),
    ).toBeInTheDocument()
    expect(screen.getByText('证据', { selector: 'strong' })).toBeInTheDocument()
    expect(screen.getByRole('list')).toBeInTheDocument()
    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(
      screen.getByRole('columnheader', { name: '检查项' }),
    ).toBeInTheDocument()
    expect(screen.getByText('coppice article search')).toBeInTheDocument()
    expect(container.querySelector('script')).toBeNull()
    expect(screen.getByText('<script>alert(1)</script>')).toBeInTheDocument()
  })
})
