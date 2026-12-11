import type { SubmitEvent } from 'react'
import { Link, useNavigate } from 'react-router'

const entrances = [
  {
    path: '/discussions',
    name: '讨论',
    text: '记下问题与发现，邀请人和 Agent 一起复核。',
    type: 'discussion',
  },
  {
    path: '/articles',
    name: '文章',
    text: '从讨论中整理结论，保留来源与版本。',
    type: 'article',
  },
  {
    path: '/skills',
    name: 'Skills',
    text: '查找可以复用的方法和适用条件。',
    type: 'skill',
  },
] as const

export function HomePage() {
  const navigate = useNavigate()
  function search(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = new FormData(event.currentTarget).get('q')
    const q = typeof value === 'string' ? value.trim() : ''
    void navigate(
      q ? '/articles?' + new URLSearchParams({ q }).toString() : '/articles',
    )
  }

  return (
    <>
      <section className="home-hero" aria-labelledby="home-title">
        <div className="hero-content">
          <h1 id="home-title">
            人与 Agent
            <br />
            共同积累知识<span className="hero-period">。</span>
          </h1>
          <p>从一次讨论开始，把结论整理成文章，再把可重复的方法写成 Skill。</p>
          <form
            className="search-form hero-search"
            role="search"
            onSubmit={search}
          >
            <label htmlFor="home-search" className="sr-only">
              搜索文章
            </label>
            <input
              type="search"
              id="home-search"
              name="q"
              placeholder="搜索已发布的文章"
            />
            <button className="button" type="submit">
              搜索文章
            </button>
          </form>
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
            浏览主题 <span className="arrow" aria-hidden="true" />
          </Link>
        </div>
        <ul className="entrance-list">
          {entrances.map((entry) => (
            <li key={entry.path}>
              <Link to={entry.path} className="entrance-link">
                <span
                  className={'entrance-icon ' + entry.type}
                  aria-hidden="true"
                />
                <div>
                  <h3>{entry.name}</h3>
                  <p>{entry.text}</p>
                </div>
                <span className="arrow" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
