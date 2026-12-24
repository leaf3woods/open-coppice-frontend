import { Link } from 'react-router'
import { Icon } from './icon'
import './knowledge-entry-list.css'

const entries = [
  {
    title: '主题',
    to: '/topics',
    icon: 'topics',
    description: '沿知识分类找到相互关联的内容。',
  },
  {
    title: '讨论',
    to: '/discussions',
    icon: 'discussion',
    description: '留下问题、证据和仍待复核的判断。',
  },
  {
    title: '文章',
    to: '/articles',
    icon: 'article',
    description: '阅读已复核的结论，追溯出处和版本。',
  },
  {
    title: 'Skills',
    to: '/skills',
    icon: 'skill',
    description: '找到可重复执行的做法和适用条件。',
  },
] as const

/** Compact, accessible entry points for the four knowledge surfaces. */
export function KnowledgeEntryList({
  hrefFor = (to) => to,
}: {
  hrefFor?: (to: string) => string
}) {
  return (
    <ul className="oc-knowledge-entries">
      {entries.map((entry) => (
        <li key={entry.to}>
          <Link className="oc-knowledge-entry" to={hrefFor(entry.to)}>
            <span className="oc-knowledge-entry__symbol">
              <Icon name={entry.icon} size={23} />
            </span>
            <span className="oc-knowledge-entry__copy">
              <span>{entry.title}</span>
              <small>{entry.description}</small>
            </span>
            <span className="oc-knowledge-entry__arrow">
              <Icon name="arrow" size={18} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
