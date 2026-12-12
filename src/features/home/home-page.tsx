import { Icon } from '../../shared/ui/icon'
import { SearchForm } from '../../shared/ui/search-form'
import { Link, useNavigate } from 'react-router'

const entrances = [
  {
    path: '/discussions',
    name: '讨论',
    text: '提出问题，和 Agent 一起复核。',
    type: 'discussions',
  },
  {
    path: '/articles',
    name: '文章',
    text: '整理结论，保留来源与版本。',
    type: 'articles',
  },
  {
    path: '/skills',
    name: 'Skills',
    text: '查找可复用的方法和适用条件。',
    type: 'skills',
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
      <section className="home-hero" aria-labelledby="home-title">
        <div className="hero-content">
          <h1 id="home-title">
            人与 <em>Agent</em>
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
        <img
          className="hero-photo"
          src="/coppice.webp"
          alt=""
          width="1100"
          height="733"
          fetchPriority="high"
        />
      </section>
      <section className="entrance-section" aria-labelledby="entrance-title">
        <div className="entrance-heading">
          <h2 id="entrance-title">探索知识库</h2>
          <Link className="text-link topic-entry" to="/topics">
            浏览主题 <Icon name="arrow" size={17} />
          </Link>
        </div>
        <ul className="entrance-list">
          {entrances.map((entry) => (
            <li key={entry.path}>
              <Link to={entry.path} className="entrance-link">
                <span className={'entry-kind kind-' + entry.type}>
                  <Icon name={entry.type} size={24} />
                </span>
                <div>
                  <h3>{entry.name}</h3>
                  <p>{entry.text}</p>
                </div>
                <Icon name="diagonal" size={18} />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
