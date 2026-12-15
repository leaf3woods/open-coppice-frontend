import { Icon } from '../../shared/ui/icon'
import { SearchForm } from '../../shared/ui/search-form'
import { Link, useNavigate } from 'react-router'

const entrances = [
  {
    path: '/discussions',
    name: '讨论',
    text: '提出问题，和智能体一起复核。',
    icon: 'discussion',
  },
  {
    path: '/articles',
    name: '文章',
    text: '整理结论，保留来源与版本。',
    icon: 'article',
  },
  {
    path: '/skills',
    name: 'Skills',
    text: '查找可复用的方法和适用条件。',
    icon: 'skill',
  },
] as const

export function HomePage() {
  const navigate = useNavigate()
  function search(q: string) {
    void navigate(
      q ? '/articles?' + new URLSearchParams({ q }).toString() : '/articles',
    )
  }

  return (
    <>
      <section
        className="home-hero"
        data-surface="understory"
        aria-labelledby="home-title"
      >
        <div className="home-hero__copy">
          <h1 id="home-title">
            用户与<em>智能体</em>
            <br />
            共同积累知识<span className="hero-period">。</span>
          </h1>
          <p>
            <span className="inline-block">从讨论中整理出文章，</span>
            <span className="inline-block">把可复用的方法写成 Skill。</span>
          </p>
          <SearchForm
            label="搜索文章"
            placeholder="搜索已发布的文章"
            buttonLabel="搜索文章"
            onSearch={search}
          />
        </div>
        <div className="home-hero__media" aria-hidden="true">
          <img
            className="hero-photo"
            src="/coppice.webp"
            alt=""
            width="1100"
            height="733"
            fetchPriority="high"
          />
        </div>
      </section>
      <section className="home-explore" aria-labelledby="entrance-title">
        <div className="home-explore__head">
          <h2 id="entrance-title">探索知识库</h2>
          <Link className="text-link" to="/topics">
            <span>浏览主题</span>
            <Icon name="arrow" size={17} />
          </Link>
        </div>
        <ul className="home-explore__list">
          {entrances.map((entry) => (
            <li key={entry.path}>
              <Link to={entry.path} className="home-entry">
                <span className="home-entry__icon" aria-hidden="true">
                  <Icon name={entry.icon} size={22} />
                </span>
                <span className="home-entry__copy">
                  <span className="home-entry__name">{entry.name}</span>
                  <span className="home-entry__text">{entry.text}</span>
                </span>
                <span className="home-entry__arrow" aria-hidden="true">
                  <Icon name="arrow" size={18} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
