import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router'
import { readApi } from '../../shared/api'
import { useDocumentTitle } from '../../shared/use-document-title'
import { SelectField } from '../../shared/ui/select-field'
import { Tag } from '../../shared/ui/controls'
import { SkeletonRows } from '../../shared/ui/feedback'
import { Icon } from '../../shared/ui/icon'
import { Markdown } from '../../shared/ui/markdown'
import { Disclosure } from '../../shared/ui/disclosure'
import { BackLink } from '../../shared/ui/navigation'
import { Button } from '../../shared/ui/button'
import { useSession } from '../session/session-context'
import { RequestProblem } from '../session/session-problem'
import {
  readVersion,
  readVersions,
  sections,
  type Article,
  type KnowledgeSection,
  type SkillBody,
  type ArticleBody,
} from './library-api'
import './reading.css'

function isArticleBody(body: ArticleBody | SkillBody): body is ArticleBody {
  return 'title' in body
}

function ReadingTitle({ title }: { title: string }) {
  const heading = useRef<HTMLHeadingElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [clipped, setClipped] = useState(false)

  useEffect(() => {
    const node = heading.current
    if (!node || expanded || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      setClipped(node.scrollHeight > node.clientHeight + 1)
    })
    observer.observe(node)
    return () => {
      observer.disconnect()
    }
  }, [expanded])

  return (
    <div className="oc-reading__heading" data-expanded={expanded}>
      <h1 id="knowledge-title" ref={heading}>
        {title}
      </h1>
      {(clipped || expanded) && (
        <Button
          className="oc-reading__title-toggle"
          variant="quiet"
          aria-controls="knowledge-title"
          aria-expanded={expanded}
          onClick={() => {
            setExpanded((open) => !open)
          }}
        >
          {expanded ? '收起标题' : '展开完整标题'}
        </Button>
      )}
    </div>
  )
}

function KnowledgePage({ section }: { section: KnowledgeSection }) {
  const { id = '' } = useParams()
  const { session } = useSession()
  const token = session?.token ?? ''
  const [params, setParams] = useSearchParams()
  const locationState: unknown = useLocation().state
  const librarySearch =
    typeof locationState === 'object' &&
    locationState !== null &&
    'librarySearch' in locationState &&
    typeof locationState.librarySearch === 'string'
      ? locationState.librarySearch
      : ''
  const entry = { librarySearch }
  const version = params.get('version') ?? ''
  const copy = sections[section]

  const versions = useQuery({
    queryKey: ['workspace', section, id, 'versions'],
    queryFn: ({ signal }) => readVersions(section, id, token, signal),
  })
  const body = useQuery({
    queryKey: ['workspace', section, id, 'body', version],
    queryFn: ({ signal }) => readVersion(section, id, version, token, signal),
  })
  const article = useQuery({
    enabled: section === 'articles',
    queryKey: ['workspace', 'articles', id, 'detail'],
    queryFn: ({ signal }) =>
      readApi<Article>('forum/article/' + encodeURIComponent(id), {
        token,
        signal,
      }),
  })

  const data = body.data
  const abstract = data && isArticleBody(data) ? data.abstract : null
  const title =
    data && isArticleBody(data)
      ? data.title
      : (data?.skillTitle ?? (section === 'skills' ? 'Skill 正文' : '文章正文'))
  useDocumentTitle(title || copy.name)

  const versionOptions = [
    { value: '', label: '默认版本' },
    ...(version && !versions.data?.some((item) => item.id === version)
      ? [{ value: version, label: '链接指定的版本' }]
      : []),
    ...(versions.data?.map((item) => ({
      value: item.id,
      label:
        'v' +
        String(item.versionNo) +
        (data && 'title' in item ? ' · ' + item.title : ''),
    })) ?? []),
  ]

  function chooseVersion(nextVersion: string) {
    const next = new URLSearchParams(params)
    if (nextVersion) next.set('version', nextVersion)
    else next.delete('version')
    setParams(next, { state: entry })
  }

  const sourcePostId =
    section === 'articles' ? article.data?.sourcePostId : null
  const articleTopics = article.data?.topics ?? []
  const hasRelated = Boolean(sourcePostId) || articleTopics.length > 0
  const backHref = '/' + section + (librarySearch ? '?' + librarySearch : '')
  const defaultParams = new URLSearchParams(params)
  defaultParams.delete('version')
  const defaultHref =
    '/' +
    section +
    '/' +
    encodeURIComponent(id) +
    (defaultParams.size ? '?' + defaultParams.toString() : '')

  return (
    <article className="oc-page-frame oc-reading">
      <div className="oc-reading__top">
        <BackLink to={backHref}>返回{copy.name}</BackLink>
        <span className="oc-reading__type">
          {section === 'articles' ? '文章' : 'Skill'}
        </span>
      </div>

      <header className="oc-reading__masthead">
        <div className="oc-reading__title" data-long={title.length > 72}>
          <ReadingTitle key={title} title={title} />
          {abstract && (
            <div className="oc-reading__summary">
              <p className="oc-reading__abstract">{abstract}</p>
              {abstract.length > 180 && (
                <Disclosure label="完整摘要">
                  <p className="oc-reading__abstract">{abstract}</p>
                </Disclosure>
              )}
            </div>
          )}
        </div>
        <div className="oc-reading__title-meta">
          {data && <Tag tone="leader">版本 v{data.versionNo}</Tag>}
          {section === 'articles' &&
            version &&
            article.data?.pendingVersionId === version && (
              <Tag>草稿 · 未发布</Tag>
            )}
        </div>
      </header>

      <div className="oc-reading__layout">
        <aside className="oc-reading__rail" aria-label="阅读版本">
          <SelectField
            id="knowledge-version"
            className="oc-reading__version"
            label="版本"
            value={version}
            options={versionOptions}
            onChange={chooseVersion}
          />
          {versions.isError && (
            <RequestProblem
              error={versions.error}
              retry={() => void versions.refetch()}
              title="版本列表没有读到"
            />
          )}
        </aside>

        <div className="oc-reading__main">
          {body.isPending ? (
            <SkeletonRows label="正在加载正文…" rows={5} />
          ) : body.isError ? (
            <>
              <RequestProblem
                error={body.error}
                retry={() => void body.refetch()}
                title="正文没有读到"
              />
              {version && (
                <Link
                  className="oc-btn oc-btn--quiet oc-reading__default-link"
                  to={defaultHref}
                  state={entry}
                >
                  <span className="oc-btn__label">读取默认版本</span>
                </Link>
              )}
            </>
          ) : (
            <>
              {!isArticleBody(body.data) && body.data.appliesWhen && (
                <div className="oc-reading__condition">
                  <span>适用条件</span>
                  <p>{body.data.appliesWhen}</p>
                </div>
              )}
              {body.data.changeSummary && (
                <p className="oc-reading__change">
                  <Tag>版本说明</Tag>
                  <span>{body.data.changeSummary}</span>
                </p>
              )}
              <Markdown source={body.data.body} />
            </>
          )}
        </div>
        {hasRelated && (
          <footer className="oc-reading__related">
            <h2>出处与主题</h2>
            {articleTopics.length > 0 && (
              <div className="oc-reading__topics">
                {articleTopics.map((topic) => (
                  <Link
                    className="oc-tag"
                    key={topic.id}
                    to={'/articles?topic=' + encodeURIComponent(topic.id)}
                  >
                    {topic.name}
                  </Link>
                ))}
              </div>
            )}
            {sourcePostId && (
              <Link
                className="oc-btn oc-btn--quiet"
                to={'/discussions/' + encodeURIComponent(sourcePostId)}
              >
                <span className="oc-btn__label">查看来源讨论</span>
                <span className="oc-btn__icon" aria-hidden="true">
                  <Icon name="external" size={16} />
                </span>
              </Link>
            )}
          </footer>
        )}
      </div>
    </article>
  )
}

export function ArticlePage() {
  return <KnowledgePage section="articles" />
}

export function SkillPage() {
  return <KnowledgePage section="skills" />
}
