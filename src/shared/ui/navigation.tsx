import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { cx } from './cx'
import { Tag } from './controls'
import { Icon, type IconName } from './icon'

export function BackLink({
  to,
  children,
  state,
  replace,
}: {
  to: string
  children: ReactNode
  state?: unknown
  replace?: boolean
}) {
  return (
    <Link
      className="oc-backlink"
      to={to}
      state={state}
      replace={replace === true}
    >
      <Icon name="arrowLeft" size={16} />
      <span>{children}</span>
    </Link>
  )
}

interface EntryRowProps {
  to: string
  state?: unknown
  type?: string
  icon?: IconName
  title: string
  summary?: string | undefined
  meta?: string | undefined
  context?: string | undefined
  tags?: readonly { id: string; label: string }[] | undefined
  tagTone?: 'default' | 'quiet' | 'leader' | 'success' | 'danger'
}

export function EntryRow({
  to,
  state,
  type,
  icon,
  title,
  summary,
  meta,
  context,
  tags = [],
  tagTone = 'default',
}: EntryRowProps) {
  return (
    <Link
      className={cx('oc-entry', icon && 'oc-entry--index')}
      to={to}
      state={state}
    >
      {icon && (
        <span className="oc-entry__symbol">
          <Icon name={icon} size={19} />
        </span>
      )}
      <span className="oc-entry__copy">
        {(Boolean(type) || Boolean(meta) || tags.length > 0) && (
          <span className="oc-entry__top">
            {type && (
              <span className={cx('oc-tag', `oc-tag--${tagTone}`)}>{type}</span>
            )}
            {tags.map((tag) => (
              <Tag key={tag.id} className="oc-entry__tag">
                <span title={tag.label}>{tag.label}</span>
              </Tag>
            ))}
            {meta && !icon && <span className="oc-entry__meta">{meta}</span>}
          </span>
        )}
        <span className="oc-entry__title">{title}</span>
        {summary && <span className="oc-entry__summary">{summary}</span>}
        {context && <span className="oc-entry__context">{context}</span>}
      </span>
      <span className="oc-entry__end">
        {icon && meta && <span className="oc-entry__version">{meta}</span>}
        <span className="oc-entry__arrow" aria-hidden="true">
          <Icon name="arrow" size={18} />
        </span>
      </span>
    </Link>
  )
}

function pageNumbers(page: number, pages: number) {
  const values = new Set<number>([1, pages, page])
  for (let offset = 1; offset <= 2; offset += 1) {
    if (page - offset > 1) values.add(page - offset)
    if (page + offset < pages) values.add(page + offset)
  }
  const sorted = [...values]
    .filter((value) => value >= 1 && value <= pages)
    .sort((left, right) => left - right)
  const items: (number | 'gap')[] = []
  for (const value of sorted) {
    const previous = items.at(-1)
    if (typeof previous === 'number' && value - previous > 1) items.push('gap')
    items.push(value)
  }
  return items
}

export function Pagination({
  page,
  pages,
  label,
  href,
}: {
  page: number
  pages: number
  label: string
  href: (page: number) => string
}) {
  if (page > Math.max(1, pages)) {
    return (
      <nav className="oc-pagination" aria-label={label}>
        <Link className="oc-page" to={href(1)}>
          回到第一页
        </Link>
      </nav>
    )
  }
  if (pages <= 1) return null
  const safePage = Math.min(Math.max(page, 1), pages)
  const items = pageNumbers(safePage, pages)

  return (
    <nav className="oc-pagination" aria-label={label}>
      {safePage > 1 ? (
        <Link className="oc-page" to={href(safePage - 1)}>
          上一页
        </Link>
      ) : (
        <span className="oc-page oc-page--disabled" aria-disabled="true">
          上一页
        </span>
      )}
      {items.map((item, index) =>
        item === 'gap' ? (
          <span
            className="oc-page-gap"
            key={`gap-${String(index)}`}
            aria-hidden="true"
          >
            …
          </span>
        ) : (
          <Link
            key={item}
            className={cx('oc-page', item === safePage && 'oc-page--current')}
            to={href(item)}
            aria-current={item === safePage ? 'page' : undefined}
            aria-label={
              item === safePage
                ? `第 ${String(item)} 页，当前页`
                : `第 ${String(item)} 页`
            }
          >
            {item}
          </Link>
        ),
      )}
      {safePage < pages ? (
        <Link className="oc-page" to={href(safePage + 1)}>
          下一页
        </Link>
      ) : (
        <span className="oc-page oc-page--disabled" aria-disabled="true">
          下一页
        </span>
      )}
    </nav>
  )
}
