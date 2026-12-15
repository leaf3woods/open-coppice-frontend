import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { readApi } from '../../shared/api'
import { useDocumentTitle } from '../../shared/use-document-title'
import { buttonClassName } from '../../shared/ui/button-class'
import { SearchField, SelectField } from '../../shared/ui/controls'
import { EmptyState, SkeletonRows } from '../../shared/ui/feedback'
import { Icon } from '../../shared/ui/icon'
import { EntryRow, Pagination } from '../../shared/ui/navigation'
import { cx } from '../../shared/ui/cx'
import { useSession } from '../session/session-context'
import { RequestProblem } from '../session/session-problem'
import {
  listContent,
  listTopicOptions,
  sections,
  type Section,
  type Topic,
} from './library-api'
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
  const { session } = useSession()
  const token = session?.token ?? ''
  const [params, setParams] = useSearchParams()
  const keyword = params.get('q')?.trim() ?? ''
  const topicId = section === 'topics' ? '' : (params.get('topic') ?? '')
  const page = section === 'skills' ? 1 : safePage(params.get('page'))
  const copy = sections[section]
  useDocumentTitle(copy.name)

  const result = useQuery({
    queryKey: ['workspace', section, keyword, topicId, page],
    queryFn: ({ signal }) =>
      listContent(section, keyword, topicId, page, token, signal),
  })
  const topicChoices = useQuery({
    enabled: section !== 'topics',
    queryKey: ['workspace', 'topic-options'],
    queryFn: ({ signal }) => listTopicOptions(token, signal),
  })
  const currentTopic = useQuery({
    enabled: Boolean(topicId),
    queryKey: ['workspace', 'topic', topicId],
    queryFn: ({ signal }) =>
      readApi<Topic>('forum/topic/' + encodeURIComponent(topicId), {
        token,
        signal,
      }),
  })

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
  const topicOptions = topicChoices.data ?? []
  const hasCurrentTopic = topicOptions.some((topic) => topic.id === topicId)
  const selectOptions = [
    { value: '', label: '全部主题' },
    ...(topicId && !hasCurrentTopic
      ? [{ value: topicId, label: currentTopic.data?.name ?? '当前主题' }]
      : []),
    ...topicOptions.map((topic) => ({ value: topic.id, label: topic.name })),
  ]
  const newDiscussionHref =
    '/discussions/new' +
    (topicId ? '?topic=' + encodeURIComponent(topicId) : '')

  return (
    <section className={cx('oc-module', 'oc-index', `oc-index--${section}`)}>
      <header className="oc-index__intro oc-module__intro">
        <h1>{copy.name}</h1>
        <p>{copy.intro}</p>
      </header>

      <div className="oc-index__content oc-module__body">
        <div className="oc-index__toolbar">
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
          {section !== 'topics' && (
            <SelectField
              id="index-topic-filter"
              className="oc-index__topic"
              label="主题"
              value={topicId}
              options={selectOptions}
              onChange={chooseTopic}
            />
          )}
          {section === 'discussions' && (
            <Link className={buttonClassName()} to={newDiscussionHref}>
              <Icon name="plus" size={17} />
              <span className="oc-btn__label">发起讨论</span>
            </Link>
          )}
        </div>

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
            {result.data.items.length === 0 ? (
              <EmptyState
                title={
                  filtered
                    ? '没有符合当前条件的内容。'
                    : emptyCopy[section].title
                }
                action={
                  filtered ? (
                    <Link className={buttonClassName('quiet')} to={clearHref}>
                      <span className="oc-btn__label">清除筛选</span>
                    </Link>
                  ) : section === 'discussions' ? (
                    <Link
                      className={buttonClassName('quiet')}
                      to="/discussions/new"
                    >
                      <span className="oc-btn__label">发起第一个讨论</span>
                    </Link>
                  ) : undefined
                }
              >
                {filtered
                  ? '换一个关键词，或清除主题筛选后再试。'
                  : emptyCopy[section].body}
              </EmptyState>
            ) : section === 'topics' ? (
              <ul className="oc-topic-grid">
                {result.data.items.map((item) => (
                  <li className="oc-topic" key={item.id}>
                    <h2>{item.title}</h2>
                    <p>{item.summary}</p>
                    {item.meta && (
                      <p className="oc-topic__aliases">别名 · {item.meta}</p>
                    )}
                    <div className="oc-topic__links">
                      {(['discussions', 'articles', 'skills'] as const).map(
                        (target) => (
                          <Link
                            key={target}
                            to={
                              '/' +
                              target +
                              '?topic=' +
                              encodeURIComponent(item.id)
                            }
                            aria-label={
                              item.title + ' · ' + sections[target].name
                            }
                          >
                            {sections[target].name}
                            <Icon name="arrow" size={15} />
                          </Link>
                        ),
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="oc-entries">
                {result.data.items.map((item) => (
                  <li key={item.id}>
                    <EntryRow
                      to={'/' + section + '/' + encodeURIComponent(item.id)}
                      type={
                        section === 'discussions'
                          ? '讨论'
                          : section === 'articles'
                            ? '文章'
                            : 'Skill'
                      }
                      title={item.title}
                      summary={item.summary}
                      meta={item.meta}
                      tagTone={section === 'articles' ? 'leader' : 'default'}
                    />
                  </li>
                ))}
              </ul>
            )}

            <div className="oc-index__footer">
              <p className="oc-result-count" role="status">
                {result.data.totalItems === null
                  ? '显示 ' +
                    String(result.data.items.length) +
                    ' 项（最多 50 项）'
                  : '共 ' +
                    String(result.data.totalItems) +
                    ' ' +
                    unitLabels[section]}
              </p>
              <Pagination
                page={page}
                pages={result.data.totalPages ?? 0}
                label={copy.name + '分页'}
                href={pageHref}
              />
            </div>
          </>
        )}
      </div>
    </section>
  )
}
