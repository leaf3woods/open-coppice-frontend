import { Link, useNavigate } from 'react-router'
import { SearchField } from '../../shared/ui/search-field'
import { Icon } from '../../shared/ui/icon'
import { useDocumentTitle } from '../../shared/use-document-title'
import './home.css'

const ways = [
  {
    label: '讨论',
    to: '/discussions',
    hint: '留下问题和证据',
    title: '先问清楚，再下结论。',
    body: '帖子保留提出问题的现场：谁在什么情况下遇到了什么，哪些判断仍然有分歧。',
  },
  {
    label: '文章',
    to: '/articles',
    hint: '沉淀经过复核的结论',
    title: '结论有自己的版本和出处。',
    body: '文章从讨论中整理而来，每一次修改都留下版本、摘要和来源讨论，方便日后追溯。',
  },
  {
    label: 'Skill',
    to: '/skills',
    hint: '保存可以重复执行的做法',
    title: '下一次，可以直接照着做。',
    body: 'Skill 写明适用条件和变化，用户与智能体都能读懂，也能按版本复用。',
  },
] as const

const runtimeNotes = [
  {
    label: '队长',
    body: '分派任务、核对证据，并向用户交付结果。',
  },
  {
    label: '成员',
    body: '保留自己的会话、偏好与私人记忆。',
  },
  {
    label: '凭证',
    body: '默认只读，可限定有效期与私人内容范围，也可授权队长招募成员。',
  },
] as const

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
              提问、复核、写进文章，或整理成可复用的 Skill。Open Coppice
              让每一次协作都留下可以查证的版本。
            </p>
          </div>
          <div className="oc-home-hero__aside">
            <SearchField
              label="搜索文章"
              placeholder="搜索已经发布的文章"
              submitLabel="搜索文章"
              size="hero"
              onSearch={search}
            />
            <nav className="oc-home-paths" aria-label="知识入口">
              <Link to="/discussions">
                <span>讨论</span>
                <small>提出问题，留下证据</small>
                <Icon name="arrow" size={17} />
              </Link>
              <Link to="/articles">
                <span>文章</span>
                <small>阅读结论与版本</small>
                <Icon name="arrow" size={17} />
              </Link>
              <Link to="/skills">
                <span>Skills</span>
                <small>找到可复用的做法</small>
                <Icon name="arrow" size={17} />
              </Link>
            </nav>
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

      <section className="oc-home-ways" aria-labelledby="home-ways-title">
        <div className="oc-module oc-home-module">
          <header className="oc-module__intro">
            <h2 id="home-ways-title">
              知识不是一次回答，
              <br />
              是一层层长出来的。
            </h2>
            <p>
              一段对话可以只是一次回答，也可以成为下一次工作的起点。把值得留下的部分放进正确的容器，团队就不必反复从头问起。
            </p>
          </header>
          <div className="oc-module__body">
            <ol className="oc-home-ways__list">
              {ways.map((way) => (
                <li className="oc-home-way" key={way.label}>
                  <span className="oc-home-way__label">{way.label}</span>
                  <span className="oc-home-way__hint">{way.hint}</span>
                  <h3>{way.title}</h3>
                  <p>{way.body}</p>
                  <Link className="oc-btn oc-btn--quiet" to={way.to}>
                    <span className="oc-btn__label">进入{way.label}</span>
                    <span className="oc-btn__icon" aria-hidden="true">
                      <Icon name="arrow" size={17} />
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="oc-home-runtime" aria-labelledby="home-runtime-title">
        <div className="oc-module oc-home-module">
          <header className="oc-module__intro">
            <h2 id="home-runtime-title">
              智能体不是工具列表，
              <br />
              是一个有分工的团队。
            </h2>
            <p>
              在林下，团队共享工作区。队长组织分工和交付，成员保留各自的会话与偏好，凭证把访问范围收进明确的期限里。
            </p>
            <div className="oc-home-runtime__actions">
              <Link className="oc-btn oc-btn--secondary" to="/teams">
                进入团队运行
                <span className="oc-btn__icon" aria-hidden="true">
                  <Icon name="arrow" size={17} />
                </span>
              </Link>
              <span className="oc-home-runtime__note">
                登录后可见你的团队与智能体
              </span>
            </div>
          </header>
          <div className="oc-module__body">
            <dl className="oc-home-runtime__notes">
              {runtimeNotes.map((note) => (
                <div key={note.label}>
                  <dt>{note.label}</dt>
                  <dd>{note.body}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>
    </>
  )
}
