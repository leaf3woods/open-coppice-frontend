import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { useTopicOptions } from './use-topic-options'
import { useDocumentTitle } from '../../shared/use-document-title'
import { buttonClassName } from '../../shared/ui/button-class'
import { SearchField } from '../../shared/ui/search-field'
import { SelectField } from '../../shared/ui/select-field'
import { EmptyState, SkeletonRows } from '../../shared/ui/feedback'
import { Icon } from '../../shared/ui/icon'
import { KnowledgeAuthoring } from './knowledge-authoring'
import { AssistantWorkspace } from '../discussions/assistant-workspace'
import { IndexHeader } from './index-header'
import { TopicsPage } from './topics-page'
import { EntryRow, Pagination } from '../../shared/ui/navigation'
import { useSession } from '../session/session-context'
import { RequestProblem } from '../session/session-problem'
import { listContent, sections, type Section } from './library-api'
import './library.css'

const unitLabels: Record<Section, string> = {
  topics: '个主题',
  discussions: '条讨论',
  articles: '篇文章',
  skills: '项 Skill',
}

const emptyCopy: Record<Section, { title: string; body: string }> = {
  topics: {
    title: '还没有主题。',
    body: '主题会随着讨论和知识整理慢慢长出来。',
  },
  discussions: {
    title: '这里还没有讨论。',
    body: '把发现写成一个问题，其他人会在这里回复。',
  },
  articles: {
    title: '这里还没有文章。',
    body: '当讨论中的结论经过复核，它们会被整理成文章。',
  },
  skills: {
    title: '这里还没有 Skill。',
    body: '可复用的方法会出现在这里，并保留各自的版本。',
  },
}

function safePage(value: string | null) {
  const page = Number(value)
  return Number.isSafeInteger(page) && page > 0 && page <= 100_000_000
    ? page
    : 1
}

export function LibraryPage({ section }: { section: Section }) {
  return section === 'topics' ? (
    <TopicsPage />
  ) : (
    <ContentIndex section={section} />
  )
}

function ContentIndex({ section }: { section: Exclude<Section, 'topics'> }) {
  const { session } = useSession()
  const token = session?.token ?? ''
  const [params, setParams] = useSearchParams()
  const keyword = params.get('q')?.trim() ?? ''
  const topicId = params.get('topic') ?? ''
  const page = section === 'skills' ? 1 : safePage(params.get('page'))
  const copy = sections[section]
  useDocumentTitle(copy.name)

  const result = useQuery({
    queryKey: ['workspace', section, keyword, topicId, page],
    queryFn: ({ signal }) =>
      listContent(section, keyword, topicId, page, token, signal),
  })
  const topics = useTopicOptions(token, topicId)

  function runSearch(value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set('q', value)
    else next.delete('q')
    next.delete('page')
    setParams(next, { replace: true })
  }

  function chooseTopic(value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set('topic', value)
    else next.delete('topic')
    next.delete('page')
    setParams(next, { replace: true })
  }

  function pageHref(value: number) {
    const next = new URLSearchParams(params)
    if (value === 1) next.delete('page')
    else next.set('page', String(value))
    return '?' + next.toString()
  }

  const clearParams = new URLSearchParams(params)
  clearParams.delete('q')
  clearParams.delete('topic')
  clearParams.delete('page')
  const clearHref = clearParams.size ? '?' + clearParams.toString() : '?'
  const filtered = Boolean(keyword || topicId)
  const activeTopic = topics.options.find((option) => option.value === topicId)
  const newDiscussionHref =
    '/discussions/new' +
    (topicId ? '?topic=' + encodeURIComponent(topicId) : '')

  return (
    <section className="oc-page-frame oc-index">
      <IndexHeader
        title={copy.name}
        description={copy.intro}
        action={
          section !== 'discussions' ? (
            <KnowledgeAuthoring
              section={section}
              token={token}
              topicId={topicId}
              topics={topics.options}
            />
          ) : (
            <div className="oc-index__actions">
              <AssistantWorkspace token={token} topicId={topicId} />
              <Link className={buttonClassName()} to={newDiscussionHref}>
                <Icon name="plus" size={17} />
                <span className="oc-btn__label">发起讨论</span>
              </Link>
            </div>
          )
        }
      />
      <div className="oc-index__content">
        <div
          className="oc-index__toolbar"
          role="group"
          aria-label={copy.name + '筛选'}
        >
          <SearchField
            key={keyword}
            label={'搜索' + copy.name}
            placeholder="按关键词搜索"
            initialValue={keyword}
            submitLabel={'搜索' + copy.name}
            clearSubmits
            onClear={() => {
              runSearch('')
            }}
            onSearch={(value) => {
              runSearch(value)
            }}
          />

          <SelectField
            id="index-topic-filter"
            className="oc-index__topic"
            label="主题"
            value={topicId}
            options={[{ value: '', label: '全部主题' }, ...topics.options]}
            onChange={chooseTopic}
          />
        </div>

        {topics.error && (
          <RequestProblem
            title="主题选项没有读到"
            error={topics.error}
            retry={topics.retry}
          />
        )}
        {result.isPending ? (
          <SkeletonRows label={'正在加载' + copy.name + '…'} />
        ) : result.isError ? (
          <RequestProblem
            error={result.error}
            retry={() => void result.refetch()}
            title={'没能读到' + copy.name}
          />
        ) : (
          <>
            <div className="oc-index__results">
              <p className="oc-result-count" role="status">
                {result.data.totalItems === null
                  ? '显示 ' +
                    String(result.data.items.length) +
                    ' 项' +
                    (result.data.items.length === 50 ? '（最多 50 项）' : '')
                  : '共 ' +
                    String(result.data.totalItems) +
                    ' ' +
                    unitLabels[section]}
                {topicId && <span> · {activeTopic?.label ?? '当前主题'}</span>}
              </p>
              {filtered && (
                <Link className={buttonClassName('quiet')} to={clearHref}>
                  <span className="oc-btn__label">清除筛选</span>
                </Link>
              )}
            </div>
            {result.data.items.length === 0 ? (
              <EmptyState
                title={
                  filtered
                    ? '没有符合当前条件的内容。'
                    : emptyCopy[section].title
                }
                action={
                  !filtered &&
                  page > 1 && (
                    <Link className={buttonClassName('quiet')} to={pageHref(1)}>
                      <span className="oc-btn__label">返回第一页</span>
                    </Link>
                  )
                }
              >
                {filtered
                  ? '换一个关键词，或清除主题筛选后再试。'
                  : emptyCopy[section].body}
              </EmptyState>
            ) : (
              <ul
                className="oc-entries oc-index__entries"
                aria-label={copy.name + '结果'}
              >
                {result.data.items.map((item) => (
                  <li key={item.id}>
                    <EntryRow
                      to={'/' + section + '/' + encodeURIComponent(item.id)}
                      state={{ librarySearch: params.toString() }}
                      title={item.title}
                      summary={item.summary}
                      meta={item.meta}
                      context={item.context}
                      tags={item.tags}
                    />
                  </li>
                ))}
              </ul>
            )}

            {(result.data.totalPages ?? 0) > 1 && (
              <div className="oc-index__footer">
                <Pagination
                  page={page}
                  pages={result.data.totalPages ?? 0}
                  label={copy.name + '分页'}
                  href={pageHref}
                />
              </div>
            )}
          </>
        )}
      </div>
    </section>
  )
}
