import { PageHeading } from '../../shared/ui/page-heading'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams, useSearchParams } from 'react-router'
import { readApi } from '../../shared/api'
import { useSession } from '../session/session-context'
import {
  readVersion,
  readVersions,
  sections,
  type Article,
  type KnowledgeSection,
} from './library-api'
import { RequestProblem } from './request-problem'

function KnowledgePage({ section }: { section: KnowledgeSection }) {
  const { id = '' } = useParams()
  const { session } = useSession()
  const token = session?.token ?? ''
  const [params, setParams] = useSearchParams()
  const version = params.get('version') ?? ''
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
    queryKey: ['workspace', 'articles', id, 'source'],
    queryFn: ({ signal }) =>
      readApi<Article>('forum/article/' + encodeURIComponent(id), {
        token,
        signal,
      }),
  })

  const data = body.data
  const heading =
    data && 'title' in data
      ? data.title
      : section === 'skills'
        ? 'Skill 正文'
        : '文章正文'

  return (
    <article className="workspace-page reading-page">
      <Link className="back-link" to={'/' + section}>
        返回{sections[section].name}
      </Link>
      <PageHeading
        title={heading}
        description={data && 'abstract' in data ? data.abstract : null}
      />
      <div className="reading-tools">
        <div className="version-picker">
          <label htmlFor="knowledge-version">版本</label>
          <select
            id="knowledge-version"
            value={version}
            onChange={(event) => {
              const next = new URLSearchParams(params)
              if (event.target.value) next.set('version', event.target.value)
              else next.delete('version')
              setParams(next)
            }}
          >
            <option value="">默认版本</option>
            {version && !versions.data?.some((item) => item.id === version) && (
              <option value={version}>链接指定的版本</option>
            )}
            {versions.data?.map((item) => (
              <option key={item.id} value={item.id}>
                v{item.versionNo}
                {'title' in item ? ' · ' + item.title : ''}
              </option>
            ))}
          </select>
        </div>
        {article.data?.sourcePostId && (
          <Link
            className="text-link"
            to={'/discussions/' + encodeURIComponent(article.data.sourcePostId)}
          >
            查看来源讨论
          </Link>
        )}
      </div>
      {versions.isError && (
        <RequestProblem
          error={versions.error}
          retry={() => void versions.refetch()}
        />
      )}
      {body.isPending ? (
        <p className="feedback" role="status">
          正在加载正文…
        </p>
      ) : body.isError ? (
        <RequestProblem error={body.error} retry={() => void body.refetch()} />
      ) : (
        <>
          <p className="result-count">版本 v{body.data.versionNo}</p>
          {'appliesWhen' in body.data && (
            <p className="reading-note">
              <strong>适用条件</strong> {body.data.appliesWhen}
            </p>
          )}
          {body.data.changeSummary && (
            <p className="reading-note">
              <strong>版本说明</strong> {body.data.changeSummary}
            </p>
          )}
          <div className="prose-text">{body.data.body}</div>
        </>
      )}
    </article>
  )
}

export function ArticlePage() {
  return <KnowledgePage section="articles" />
}

export function SkillPage() {
  return <KnowledgePage section="skills" />
}
