import { PageHeading } from '../../shared/ui/page-heading'
import { EntryLink } from '../../shared/ui/entry-link'
import { Icon } from '../../shared/ui/icon'
import { SearchForm } from '../../shared/ui/search-form'
import { Pagination } from '../../shared/ui/pagination'
import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { readApi } from '../../shared/api'
import { useSession } from '../session/session-context'
import { listContent, sections, type Section, type Topic } from './library-api'
import { RequestProblem } from './request-problem'

export function LibraryPage({ section }: { section: Section }) {
  const { session } = useSession()
  const token = session?.token ?? ''
  const [params, setParams] = useSearchParams()
  const keyword = params.get('q')?.trim() ?? ''
  const topicId = section === 'topics' ? '' : (params.get('topic') ?? '')
  const pageValue = Number(params.get('page'))
  const page =
    section !== 'skills' &&
    Number.isSafeInteger(pageValue) &&
    pageValue > 0 &&
    pageValue <= 100_000_000
      ? pageValue
      : 1
  const result = useQuery({
    queryKey: ['workspace', section, keyword, topicId, page],
    queryFn: ({ signal }) =>
      listContent(section, keyword, topicId, page, token, signal),
  })
  const topic = useQuery({
    enabled: Boolean(topicId),
    queryKey: ['workspace', 'topic', topicId],
    queryFn: ({ signal }) =>
      readApi<Topic>('forum/topic/' + encodeURIComponent(topicId), {
        token,
        signal,
      }),
  })
  const copy = sections[section]
  const fallbackTopic = '按主题筛选'

  function runSearch(value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set('q', value)
    else next.delete('q')
    next.delete('page')
    setParams(next)
  }

  function pageLink(value: number) {
    const next = new URLSearchParams(params)
    if (value === 1) next.delete('page')
    else next.set('page', String(value))
    return '?' + next.toString()
  }

  const clearTopic = new URLSearchParams(params)
  clearTopic.delete('topic')
  clearTopic.delete('page')

  return (
    <section className="workspace-page">
      <PageHeading title={copy.name} description={copy.intro}>
        {section === 'discussions' && (
          <Link
            className="button"
            to={
              '/discussions/new' +
              (topicId ? '?topic=' + encodeURIComponent(topicId) : '')
            }
          >
            <Icon name="plus" size={18} />
            发起讨论
          </Link>
        )}
      </PageHeading>
      <div className="toolbar">
        <SearchForm
          label={'搜索' + copy.name}
          initial={keyword}
          onSearch={runSearch}
        />
        {topicId && (
          <div className="topic-filter">
            <span>{topic.data?.name ?? fallbackTopic}</span>
            <Link className="text-link" to={'?' + clearTopic.toString()}>
              清除主题
            </Link>
          </div>
        )}
      </div>
      {result.isPending ? (
        <p className="feedback" role="status">
          正在加载{copy.name}…
        </p>
      ) : result.isError ? (
        <RequestProblem
          error={result.error}
          retry={() => void result.refetch()}
        />
      ) : (
        <>
          <p className="result-count" role="status">
            {result.data.totalItems === null
              ? '显示 ' + String(result.data.items.length) + ' 项（最多 50 项）'
              : '共 ' + String(result.data.totalItems) + ' 项'}
          </p>
          {result.data.items.length === 0 ? (
            <p className="feedback">
              {keyword || topicId
                ? '没有符合当前条件的内容。'
                : '这里还没有内容。'}
            </p>
          ) : (
            <ul className="entries">
              {result.data.items.map((item) => (
                <li key={item.id}>
                  {section === 'topics' ? (
                    <div className="topic-row">
                      <div>
                        <h2>{item.title}</h2>
                        <p>{item.summary}</p>
                        {item.meta && <small>{item.meta}</small>}
                      </div>
                      <div className="topic-links">
                        {(['discussions', 'articles', 'skills'] as const).map(
                          (target) => (
                            <Link
                              className="text-link"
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
                            </Link>
                          ),
                        )}
                      </div>
                    </div>
                  ) : (
                    <EntryLink
                      icon={section}
                      title={item.title}
                      summary={item.summary}
                      meta={item.meta}
                      to={'/' + section + '/' + encodeURIComponent(item.id)}
                    />
                  )}
                </li>
              ))}
            </ul>
          )}
          <Pagination
            page={page}
            pages={result.data.totalPages ?? 0}
            href={pageLink}
          />
        </>
      )}
    </section>
  )
}
