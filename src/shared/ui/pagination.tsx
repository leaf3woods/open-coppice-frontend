import { Link } from 'react-router'

interface PaginationProps {
  page: number
  pages: number
  href: (page: number) => string
  label?: string
}

function pageItems(page: number, pages: number): (number | 'gap')[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, index) => index + 1)
  if (page <= 4) return [1, 2, 3, 4, 5, 'gap', pages]
  if (page >= pages - 3)
    return [1, 'gap', pages - 4, pages - 3, pages - 2, pages - 1, pages]
  return [1, 'gap', page - 1, page, page + 1, 'gap', pages]
}

export function Pagination({
  page,
  pages,
  href,
  label = '列表分页',
}: PaginationProps) {
  if (page <= 1 && pages <= 1) return null
  const items = pageItems(page, pages)
  return (
    <nav className="pagination" aria-label={label}>
      {page > 1 ? (
        <Link className="pagination__link" to={href(page - 1)}>
          上一页
        </Link>
      ) : (
        <span className="pagination__link" aria-disabled="true">
          上一页
        </span>
      )}
      <span className="pagination__pages">
        {items.map((item, index) =>
          item === 'gap' ? (
            <span className="pagination__gap" key={`gap-${String(index)}`}>
              …
            </span>
          ) : item === page ? (
            <span
              className="pagination__page pagination__page--current"
              aria-current="page"
              key={item}
            >
              {item}
            </span>
          ) : (
            <Link
              className="pagination__page"
              to={href(item)}
              aria-label={`第 ${String(item)} 页`}
              key={item}
            >
              {item}
            </Link>
          ),
        )}
      </span>
      {page < pages ? (
        <Link className="pagination__link" to={href(page + 1)}>
          下一页
        </Link>
      ) : (
        <span className="pagination__link" aria-disabled="true">
          下一页
        </span>
      )}
    </nav>
  )
}
