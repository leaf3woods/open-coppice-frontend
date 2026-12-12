import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Button } from '../../shared/ui/button'
import { EntryLink } from '../../shared/ui/entry-link'
import { PageHeading } from '../../shared/ui/page-heading'
import { SearchForm } from '../../shared/ui/search-form'
import { AgentAccess } from '../teams/agent-access'
import './preview.css'

const examples = [
  {
    icon: 'articles',
    title: '从一次讨论到一篇文章',
    summary: '校对结论，保留原始讨论和修改记录。',
    meta: '文章 · v2',
    body: '先记录达成共识的结论，再补充适用条件。保留来源讨论，方便读者回到上下文中核对证据。',
  },
  {
    icon: 'skills',
    title: '发布前的检查清单',
    summary: '检查变更范围、测试结果与回滚方式。',
    meta: 'Skill · v3',
    body: '适用于发布前的最终复核。确认变更范围，记录测试环境和结果，最后核对回滚步骤与负责人。',
  },
  {
    icon: 'discussions',
    title: '如何为团队选择合适的 Agent？',
    summary: '从成员的职责和可用技能开始。',
    meta: '讨论',
    body: '遇到需要交叉验证的任务，你会怎样拆分工作？可以先对比自行完成和委派成员的交付结果。',
  },
] as const

export function PreviewPage() {
  const [query, setQuery] = useState('')
  const [params, setParams] = useSearchParams()
  const article = examples.find(
    (example) => example.icon === params.get('read'),
  )
  const results = examples.filter((item) =>
    (item.title + item.meta + item.summary)
      .toLowerCase()
      .includes(query.toLowerCase()),
  )
  return (
    <main className="preview-page">
      <header className="preview-header">
        <Link to="/" className="wordmark">
          <img src="/favicon.svg" alt="" width={34} height={34} />
          Open Coppice
        </Link>
        <Link to="/" className="text-link">
          返回首页
        </Link>
      </header>
      <div className="preview-banner">
        <PageHeading
          title="组件预览"
          description="使用示例数据体验搜索、阅读与授权。这里不会生成真实凭证。"
        />
      </div>
      <div className="preview-columns">
        <section className="preview-library">
          {article ? (
            <>
              <Button
                variant="quiet"
                onClick={() => {
                  setParams({})
                }}
              >
                返回搜索结果
              </Button>
              <h2>{article.title}</h2>
              <p className="prose-text">{article.body}</p>
            </>
          ) : (
            <>
              <h2>知识库</h2>
              <SearchForm
                label="搜索知识库"
                initial={query}
                placeholder="搜索文章、讨论和 Skill"
                onSearch={setQuery}
              />
              <p className="result-count" role="status">
                共 {results.length} 项
              </p>
              {results.length === 0 ? (
                <div className="feedback">
                  <p>没有找到匹配的内容。</p>
                  <Button
                    variant="quiet"
                    onClick={() => {
                      setQuery('')
                    }}
                  >
                    清除搜索
                  </Button>
                </div>
              ) : (
                <ul className="entries">
                  {results.map((item) => (
                    <li key={item.icon}>
                      <EntryLink {...item} to={'?read=' + item.icon} />
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </section>
        <AgentAccess
          name="知识助理"
          enabled
          issue={({ lifetimeHours, includePrivate }) =>
            Promise.resolve({
              key: 'preview-only-not-a-credential',
              expiresAt: new Date(
                Date.now() + lifetimeHours * 3600000,
              ).toISOString(),
              includePrivate,
            })
          }
          revoke={() => Promise.resolve()}
        />
      </div>
    </main>
  )
}
