import { Link } from 'react-router'
import { Icon, type IconName } from './icon'

export type EntryLinkIcon = 'discussions' | 'articles' | 'skills' | 'team'

const entryIcons: Record<EntryLinkIcon, IconName> = {
  discussions: 'discussion',
  articles: 'article',
  skills: 'skill',
  team: 'group',
}

interface EntryProps {
  to: string
  icon: EntryLinkIcon
  title: string
  summary: string | null | undefined
  meta?: string | undefined
}

export function EntryLink({ to, icon, title, summary, meta }: EntryProps) {
  return (
    <Link to={to} className="entry-link">
      <span className="entry-icon" aria-hidden="true">
        <Icon name={entryIcons[icon]} size={20} />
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
