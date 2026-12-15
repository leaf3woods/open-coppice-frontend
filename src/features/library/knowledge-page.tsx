import { useQuery } from '@tanstack/react-query'
import { Link, useParams, useSearchParams } from 'react-router'
import { readApi } from '../../shared/api'
import { useDocumentTitle } from '../../shared/use-document-title'
import { SelectField, Tag } from '../../shared/ui/controls'
import { SkeletonRows } from '../../shared/ui/feedback'
import { Icon } from '../../shared/ui/icon'
import { Markdown } from '../../shared/ui/markdown'
import { BackLink } from '../../shared/ui/navigation'
import { useSession } from '../session/session-context'
import { RequestProblem } from '../session/session-problem'
import {
  readVersion,
  readVersions,
  sections,
  type Article,
  type KnowledgeSection,
  type Skill,
  type SkillBody,
  type ArticleBody,
} from './library-api'
import './reading.css'

function isArticleBody(body: ArticleBody | SkillBody): body is ArticleBody {
  return 'title' in body
}

function KnowledgePage({ section }: { section: KnowledgeSection }) {
  const { id = '' } = useParams()
  const { session } = useSession()
  const token = session?.token ?? ''
  const [params, setParams] = useSearchParams()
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
  const skill = useQuery({
    enabled: section === 'skills',
    queryKey: ['workspace', 'skills', id, 'summary'],
    queryFn: ({ signal }) =>
      readApi<Skill[]>('skill?limit=50', { token, signal }),
    select: (items) => items.find((item) => item.id === id),
  })

  const data = body.data
  const title =
    data && isArticleBody(data)
      ? data.title
      : (skill.data?.title ??
        (section === 'skills' ? 'Skill 正文' : '文章正文'))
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
    setParams(next)
  }

  const sourcePostId =
    section === 'articles' ? article.data?.sourcePostId : null
  const backHref = '/' + section
  const defaultParams = new URLSearchParams(params)
  defaultParams.delete('version')
  const defaultHref =
    '/' +
    section +
    '/' +
    encodeURIComponent(id) +
    (defaultParams.size ? '?' + defaultParams.toString() : '')

  return (
    <article className="oc-reading">
      <div className="oc-reading__top">
        <BackLink to={backHref}>返回{copy.name}</BackLink>
        <span className="oc-reading__type">
          {section === 'articles' ? '文章' : 'Skill'}
        </span>
      </div>

      <header className="oc-reading__masthead">
        <div className="oc-reading__title">
          <h1>{title}</h1>
          {data && isArticleBody(data) && data.abstract && (
            <p className="oc-reading__abstract">{data.abstract}</p>
          )}
          {data && !isArticleBody(data) && data.appliesWhen && (
            <p className="oc-reading__abstract">{data.appliesWhen}</p>
          )}
        </div>
        <div className="oc-reading__title-meta">
          {data && <Tag tone="leader">版本 v{data.versionNo}</Tag>}
          {data && !isArticleBody(data) && <Tag>适用条件已标明</Tag>}
        </div>
      </header>

      <div className="oc-reading__layout">
        <aside className="oc-reading__rail" aria-label="版本与来源">
          <header className="oc-reading__rail-intro">
            <h2>版本与来源</h2>
            <p>选一个版本，核对它的说明、来源和正在阅读的正文。</p>
          </header>
          <SelectField
            id="knowledge-version"
            className="oc-reading__version"
            label="版本"
            value={version}
            options={versionOptions}
            onChange={chooseVersion}
          />
          <dl className="oc-reading__facts">
            <div>
              <dt>正在阅读</dt>
              <dd>{data ? 'v' + String(data.versionNo) : '读取中'}</dd>
            </div>
            <div>
              <dt>内容类型</dt>
              <dd>{section === 'articles' ? '文章' : 'Skill'}</dd>
            </div>
          </dl>
          {article.data?.topics && article.data.topics.length > 0 && (
            <div className="oc-reading__topics">
              {article.data.topics.map((topic) => (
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
