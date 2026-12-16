import './markdown.css'
import type { ReactNode } from 'react'

type Block =
  | { type: 'heading'; level: 2 | 3 | 4; text: string }
  | { type: 'paragraph'; lines: string[] }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'quote'; lines: string[] }
  | { type: 'code'; language: string; text: string }
  | {
      type: 'table'
      header: string[]
      rows: string[][]
      align: ('left' | 'center' | 'right' | undefined)[]
    }

function cells(line: string) {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim())
}

function isTableSeparator(line: string) {
  return /^\s*\|?\s*:?-{3,}:?(\s*\|\s*:?-{3,}:?)*\s*\|?\s*$/.test(line)
}

function parse(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n')
  const blocks: Block[] = []
  let index = 0

  while (index < lines.length) {
    const line = lines[index] ?? ''
    if (!line.trim()) {
      index += 1
      continue
    }

    const fence = /^```(\S*)\s*$/.exec(line.trim())
    if (fence) {
      const code: string[] = []
      index += 1
      while (index < lines.length && !(lines[index] ?? '').startsWith('```')) {
        code.push(lines[index] ?? '')
        index += 1
      }
      if (index < lines.length) index += 1
      blocks.push({
        type: 'code',
        language: fence[1] ?? '',
        text: code.join('\n'),
      })
      continue
    }

    const heading = /^(#{1,6})\s+(.+)$/.exec(line)
    if (heading) {
      const level =
        (heading[1]?.length ?? 2) <= 2 ? 2 : heading[1]?.length === 3 ? 3 : 4
      blocks.push({ type: 'heading', level, text: heading[2] ?? '' })
      index += 1
      continue
    }

    if (line.trim().startsWith('>')) {
      const quote: string[] = []
      while (
        index < lines.length &&
        (lines[index] ?? '').trim().startsWith('>')
      ) {
        quote.push((lines[index] ?? '').trim().slice(1).replace(/^\s/, ''))
        index += 1
      }
      blocks.push({ type: 'quote', lines: quote })
      continue
    }

    if (line.trim().startsWith('|')) {
      const next = lines[index + 1] ?? ''
      if (isTableSeparator(next)) {
        const header = cells(line)
        const align = cells(next).map((cell) => {
          if (cell.startsWith(':') && cell.endsWith(':')) return 'center'
          if (cell.endsWith(':')) return 'right'
          return undefined
        })
        index += 2
        const rows: string[][] = []
        while (
          index < lines.length &&
          (lines[index] ?? '').trim().startsWith('|')
        ) {
          rows.push(cells(lines[index] ?? ''))
          index += 1
        }
        blocks.push({ type: 'table', header, rows, align })
        continue
      }
    }

    const bullet = /^\s*[-*]\s+(.+)$/.exec(line)
    const numbered = /^\s*\d+\.\s+(.+)$/.exec(line)
    if (bullet || numbered) {
      const ordered = Boolean(numbered)
      const items: string[] = []
      while (index < lines.length) {
        const match = ordered
          ? /^\s*\d+\.\s+(.+)$/.exec(lines[index] ?? '')
          : /^\s*[-*]\s+(.+)$/.exec(lines[index] ?? '')
        if (!match) break
        items.push(match[1] ?? '')
        index += 1
      }
      blocks.push({ type: 'list', ordered, items })
      continue
    }

    // All block parsers declined this line. Consume it even if it resembles a block opener.
    const paragraph = [line.trim()]
    index += 1
    while (index < lines.length) {
      const next = lines[index] ?? ''
      if (
        !next.trim() ||
        /^#{1,6}\s+/.test(next) ||
        next.trim().startsWith('```') ||
        next.trim().startsWith('>') ||
        /^\s*[-*]\s+/.test(next) ||
        /^\s*\d+\.\s+/.test(next) ||
        (next.trim().startsWith('|') &&
          isTableSeparator(lines[index + 1] ?? ''))
      ) {
        break
      }
      paragraph.push(next.trim())
      index += 1
    }
    blocks.push({ type: 'paragraph', lines: paragraph })
  }

  return blocks
}

function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index}>{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={index}>{part.slice(1, -1)}</code>
    }
    if (index === 0) return part
    return <span key={index}>{part}</span>
  })
}

function lines(text: string[]) {
  return text.map((line, index) => (
    <span key={index}>
      {index > 0 && <br />}
      {inline(line)}
    </span>
  ))
}

export function Markdown({ source }: { source: string }) {
  const blocks = parse(source)
  return (
    <div className="oc-prose">
      {blocks.map((block, index) => {
        switch (block.type) {
          case 'heading': {
            if (block.level === 2) {
              return <h2 key={index}>{inline(block.text)}</h2>
            }
            if (block.level === 3) {
              return <h3 key={index}>{inline(block.text)}</h3>
            }
            return <h4 key={index}>{inline(block.text)}</h4>
          }
          case 'paragraph':
            return <p key={index}>{lines(block.lines)}</p>
          case 'list': {
            if (block.ordered) {
              return (
                <ol key={index}>
                  {block.items.map((item, itemIndex) => (
                    <li key={itemIndex}>{inline(item)}</li>
                  ))}
                </ol>
              )
            }
            return (
              <ul key={index}>
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex}>{inline(item)}</li>
                ))}
              </ul>
            )
          }
          case 'quote':
            return <blockquote key={index}>{lines(block.lines)}</blockquote>
          case 'code':
            return (
              <pre key={index} data-language={block.language || undefined}>
                <code>{block.text}</code>
              </pre>
            )
          case 'table':
            return (
              <div
                className="oc-prose__table"
                key={index}
                role="region"
                aria-label="正文表格"
                tabIndex={0}
              >
                <table>
                  <thead>
                    <tr>
                      {block.header.map((cell, cellIndex) => (
                        <th
                          scope="col"
                          key={cellIndex}
                          style={{ textAlign: block.align[cellIndex] }}
                        >
                          {inline(cell)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, rowIndex) => (
                      <tr key={rowIndex}>
                        {row.map((cell, cellIndex) => (
                          <td
                            key={cellIndex}
                            style={{ textAlign: block.align[cellIndex] }}
                          >
                            {inline(cell)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          default:
            return null
        }
      })}
    </div>
  )
}
