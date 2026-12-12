import { Link } from 'react-router'

interface PaginationProps {
  page: number
  pages: number
  href: (page: number) => string
  label?: string
}

export function Pagination({
  page,
  pages,
  href,
  label = '列表分页',
}: PaginationProps) {
  if (page <= 1 && pages <= 1) return null
  return (
    <nav className="pagination" aria-label={label}>
      {page > 1 && (
        <Link className="text-link" to={href(page - 1)}>
          上一页
        </Link>
      )}
      <span>
        第 {page} 页 / 共 {pages} 页
      </span>
      {page < pages && (
        <Link className="text-link" to={href(page + 1)}>
          下一页
        </Link>
      )}
    </nav>
  )
}
