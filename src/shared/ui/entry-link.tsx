import { Link } from 'react-router'
import { Icon, type IconName } from './icon'

interface EntryProps {
  to: string
  icon: IconName
  title: string
  summary: string | null | undefined
  meta?: string | undefined
}

export function EntryLink({ to, icon, title, summary, meta }: EntryProps) {
  return (
    <Link to={to} className="entry-link">
      <span className={'entry-kind kind-' + icon}>
        <Icon name={icon} size={22} />
      </span>
      <div className="entry-info">
        <h2>{title}</h2>
        {summary && <p className="summary">{summary}</p>}
      </div>
      {meta && <small>{meta}</small>}
      <Icon name="arrow" size={18} />
    </Link>
  )
}
