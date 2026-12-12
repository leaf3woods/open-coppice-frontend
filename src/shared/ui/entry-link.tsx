import { Link } from 'react-router'
import { EntryIcon, type EntryIconName } from './entry-icon'
import { Icon } from './icon'

interface EntryProps {
  to: string
  icon: EntryIconName
  title: string
  summary: string | null | undefined
  meta?: string | undefined
}

export function EntryLink({ to, icon, title, summary, meta }: EntryProps) {
  return (
    <Link to={to} className="entry-link">
      <EntryIcon name={icon} />
      <div className="entry-info">
        <h2>{title}</h2>
        {summary && <p className="summary">{summary}</p>}
      </div>
      {meta && <small>{meta}</small>}
      <Icon name="arrow" size={18} />
    </Link>
  )
}
