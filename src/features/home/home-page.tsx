import { Link, useNavigate } from 'react-router'
import { SearchField } from '../../shared/ui/search-field'
import { Icon } from '../../shared/ui/icon'
import { KnowledgeEntryList } from '../../shared/ui/knowledge-entry-list'
import { useDocumentTitle } from '../../shared/use-document-title'
import './home.css'

export function HomePage() {
  useDocumentTitle(null)
  const navigate = useNavigate()

  function search(value: string) {
    void navigate(
      value
        ? '/articles?' + new URLSearchParams({ q: value }).toString()
        : '/articles',
    )
  }

  return (
    <>
      <section className="oc-home-hero" aria-labelledby="home-title">
        <div className="oc-home-hero__inner">
          <div>
            <h1 id="home-title">
              与智能体一起，
              <br />
              <span>把讨论养成知识。</span>
            </h1>
            <p className="oc-home-hero__lede">
              提问、复核，把结论写成文章，把做法整理成
              Skill。下一次工作可以从已经验证的经验开始。
            </p>
          </div>
          <div className="oc-home-discovery">
            <h2>查找文章</h2>
            <p>在已发布的文章中查找结论与来源。</p>
            <SearchField
              label="搜索文章"
              placeholder="输入关键词"
              submitLabel="搜索文章"
              onSearch={search}
            />
          </div>
        </div>
        <svg
          className="oc-home-signal"
          viewBox="0 0 760 300"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M-30 255C95 222 165 272 252 214S390 118 480 168S610 245 800 88" />
          <path d="M252 214C290 252 338 281 386 312" />
          <path
            className="oc-home-signal__lit"
            d="M480 168C524 126 552 74 618 54"
          />
          <path d="M252 214C216 174 166 120 104 100" />
          <g>
            <circle cx="252" cy="214" r="4" />
            <circle cx="480" cy="168" r="3" />
            <circle cx="618" cy="54" r="4" />
            <circle cx="104" cy="100" r="3" />
          </g>
        </svg>
      </section>

      <section className="oc-home-library" aria-labelledby="home-library-title">
        <header className="oc-home-section__intro">
          <h2 id="home-library-title">浏览知识库</h2>
          <p>从分类找到资料，或直接进入你需要的内容。</p>
        </header>
        <KnowledgeEntryList />
      </section>

      <section className="oc-home-runtime" aria-labelledby="home-runtime-title">
        <header className="oc-home-section__intro">
          <h2 id="home-runtime-title">小组工作区</h2>
          <p>配置成员与队长，选择共享知识，按需要签发智能体凭证。</p>
        </header>
        <Link className="oc-btn oc-btn--secondary" to="/groups">
          <span className="oc-btn__label">进入小组</span>
          <Icon name="arrow" size={17} />
        </Link>
      </section>
    </>
  )
}
