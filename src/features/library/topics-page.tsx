import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useSession } from '../session/session-context'
import { RequestProblem } from '../session/session-problem'
import { readApi } from '../../shared/api'
import { topicTree } from '../../shared/topic-tree'
import { useDocumentTitle } from '../../shared/use-document-title'
import { Button } from '../../shared/ui/button'
import { Dialog } from '../../shared/ui/overlays'
import { TextAreaField, TextField } from '../../shared/ui/fields'
import { SearchField } from '../../shared/ui/search-field'
import { SelectField } from '../../shared/ui/select-field'
import { EmptyState, SkeletonRows } from '../../shared/ui/feedback'
import { Icon } from '../../shared/ui/icon'
import { IndexHeader } from './index-header'
import { sections, type Topic } from './library-api'

const href = (id: string) => '/topics?topic=' + encodeURIComponent(id)
const builtIn = new Set(['open-coppice', 'introspection', 'global'])

export function TopicsPage() {
  useDocumentTitle('主题')
  const { session } = useSession()
  const token = session?.token ?? ''
  const [params, setParams] = useSearchParams()
  const [action, setAction] = useState<'move' | 'create' | null>(null)
  const [treeOpen, setTreeOpen] = useState(false)
  const result = useQuery({
    queryKey: ['workspace', 'topic-tree'],
    queryFn: ({ signal }) =>
      readApi<{ items: Topic[]; canManage: boolean }>('forum/topic/tree', {
        token,
        signal,
      }),
  })
  const items = result.data?.items ?? []
  const tree = topicTree(items)
  const current = tree.byId.get(params.get('topic') ?? '')
  const path = current ? tree.path(current) : []
  const q = params.get('q') ?? ''
  const rows = q
    ? items.filter((t) =>
        [t.code, t.name, t.description, ...t.aliases].some((value) =>
          value.toLowerCase().includes(q.toLowerCase()),
        ),
      )
    : tree.children(current?.id ?? '')
  function branch(parent: string, level: number) {
    return (
      <ul>
        {tree.children(parent).map((item) => (
          <li key={item.id}>
            <Link
              aria-current={current?.id === item.id ? 'page' : undefined}
              to={href(item.id)}
              onClick={() => {
                setTreeOpen(false)
              }}
            >
              <span>{item.name}</span>
              {tree.children(item.id).length > 0 && (
                <Icon name="branch" size={14} />
              )}
            </Link>
            {path[level]?.id === item.id && branch(item.id, level + 1)}
          </li>
        ))}
      </ul>
    )
  }
  function links(item: Topic) {
    return (
      <div className="oc-topic__links">
        {(['discussions', 'articles', 'skills'] as const).map((target) => (
          <Link
            key={target}
            to={'/' + target + '?topic=' + encodeURIComponent(item.id)}
            aria-label={item.name + ' · ' + sections[target].name}
          >
            {sections[target].name}
            <Icon name="diagonal" size={13} />
          </Link>
        ))}
      </div>
    )
  }
  function search(value: string) {
    setParams(value.trim() ? { q: value.trim() } : {})
  }
  return (
    <section className="oc-page-frame oc-index">
      <IndexHeader
        title="主题"
        description="浏览知识分类，找到关联的讨论、文章与 Skills。"
        action={
          result.data?.canManage && (
            <Button
              icon="plus"
              onClick={() => {
                setAction('create')
              }}
            >
              {current ? '新建子主题' : '新建主题'}
            </Button>
          )
        }
      />
      <div className="oc-index__content">
        <div className="oc-index__toolbar">
          <SearchField
            key={q}
            label="搜索主题"
            placeholder="名称、Code 或别名"
            initialValue={q}
            submitLabel="搜索主题"
            clearSubmits
            onClear={() => {
              search('')
            }}
            onSearch={search}
          />
        </div>
        {result.isPending ? (
          <SkeletonRows label="正在加载主题…" />
        ) : result.isError ? (
          <RequestProblem
            title="主题加载失败"
            error={result.error}
            retry={() => void result.refetch()}
          />
        ) : (
          <div className="oc-topic-layout">
            {items.length > 0 && (
              <aside className="oc-topic-tree" aria-label="浏览层级">
                <h2>主题层级</h2>
                <Button
                  className="oc-topic-tree__toggle"
                  icon="branch"
                  variant="secondary"
                  aria-expanded={treeOpen}
                  aria-controls="topics-tree"
                  onClick={() => {
                    setTreeOpen((open) => !open)
                  }}
                >
                  {treeOpen ? '收起主题层级' : '浏览主题层级'}
                </Button>
                <nav
                  className="oc-branches"
                  data-open={treeOpen}
                  id="topics-tree"
                  aria-label="主题树"
                >
                  {branch('', 0)}
                </nav>
              </aside>
            )}
            <div className="oc-topic-layout__body">
              {path.length > 0 && (
                <nav className="oc-topic-path" aria-label="主题路径">
                  <Link to="/topics">全部主题</Link>
                  {path.map((node) =>
                    node.id === current?.id ? (
                      <span key={node.id} aria-current="page">
                        {node.name}
                      </span>
                    ) : (
                      <Link key={node.id} to={href(node.id)}>
                        {node.name}
                      </Link>
                    ),
                  )}
                </nav>
              )}
              {current && (
                <article className="oc-topic">
                  <h2>{current.name}</h2>
                  <code>{current.code}</code>
                  <p>{current.description}</p>
                  {links(current)}
                  {result.data.canManage && !builtIn.has(current.code) && (
                    <Button
                      variant="quiet"
                      onClick={() => {
                        setAction('move')
                      }}
                    >
                      移动主题
                    </Button>
                  )}
                </article>
              )}
              <div className="oc-index__results">
                <p className="oc-result-count" role="status">
                  {q ? '搜索结果' : current ? '子主题' : '根主题'} ·{' '}
                  {rows.length}
                </p>
              </div>
              {rows.length ? (
                <ul className="oc-topic-grid">
                  {rows.map((item) => (
                    <li className="oc-topic" key={item.id}>
                      <h2>
                        <Link to={href(item.id)}>
                          {item.name}
                          <Icon name="arrow" size={16} />
                        </Link>
                      </h2>
                      <code>{item.code}</code>
                      <p>{item.description}</p>
                      {item.aliases.length > 0 && (
                        <p className="oc-topic__aliases">
                          别名 · {item.aliases.join(' · ')}
                        </p>
                      )}
                      {links(item)}
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  title={
                    q
                      ? '没有匹配的主题。'
                      : current
                        ? '没有子主题。'
                        : '还没有主题。'
                  }
                >
                  {q
                    ? '换个关键词，或清除搜索后浏览完整层级。'
                    : current
                      ? '你仍然可以查看与本主题关联的知识。'
                      : '主题用于关联讨论、文章和 Skills。'}
                </EmptyState>
              )}
            </div>
          </div>
        )}
        {action && (
          <TopicEditor
            token={token}
            items={items}
            current={current}
            move={action === 'move'}
            close={() => {
              setAction(null)
            }}
            saved={(id) => {
              setAction(null)
              setParams({ topic: id })
            }}
          />
        )}
      </div>
    </section>
  )
}

function TopicEditor({
  token,
  items,
  current,
  move,
  close,
  saved,
}: {
  token: string
  items: Topic[]
  current: Topic | undefined
  move: boolean
  close: () => void
  saved: (id: string) => void
}) {
  const client = useQueryClient()
  const [parent, setParent] = useState(
    (move ? current?.parentId : current?.id) ?? '',
  )
  const [segment, setSegment] = useState(
    move ? (current?.code.split('.').at(-1) ?? '') : '',
  )
  const prefix = items.find((item) => item.id === parent)?.code
  const path = prefix ? prefix + '.' + segment : segment
  const choices = items.filter(
    (t) =>
      !move ||
      !current ||
      (t.id !== current.id && !t.code.startsWith(current.code + '.')),
  )
  const mutation = useMutation({
    mutationFn: (fields: FormData) =>
      readApi<Topic>(
        move && current ? 'forum/topic/' + current.id + '/move' : 'forum/topic',
        {
          token,
          method: move ? 'PUT' : 'POST',
          body: move
            ? { parentId: parent || null }
            : {
                parentId: parent || null,
                codeSegment: segment,
                name: fields.get('name'),
                description: fields.get('description'),
              },
        },
      ),
    onSuccess: async (topic) => {
      await client.invalidateQueries({
        queryKey: ['workspace'],
        predicate: (query) =>
          ['topic-tree', 'topic-options', 'topic', 'groups'].includes(
            String(query.queryKey[1]),
          ),
      })
      saved(topic.id)
    },
  })
  return (
    <Dialog
      size="form"
      open
      title={move ? '移动主题' : '新建主题'}
      description={
        move
          ? '子主题将一起移动，原有 Code 将失效。文章和小组关联保持不变。'
          : '选择父主题，再填写当前层的标识。'
      }
      onClose={() => {
        if (!mutation.isPending) close()
      }}
    >
      <form
        className="oc-topic-editor"
        onSubmit={(event) => {
          event.preventDefault()
          mutation.mutate(new FormData(event.currentTarget))
        }}
      >
        <SelectField
          id="topic-parent"
          label="父主题"
          value={parent}
          onChange={setParent}
          options={[
            { value: '', label: '根层级' },
            ...choices.map((t) => ({
              value: t.id,
              label: t.name + ' · ' + t.code,
            })),
          ]}
        />
        {!move && (
          <>
            <TextField
              id="topic-name"
              name="name"
              label="主题名称"
              maxLength={200}
              required
            />
            <TextField
              id="topic-segment"
              name="segment"
              label="当前层标识"
              hint="小写字母、数字，允许用短横线连接。"
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              value={segment}
              maxLength={255}
              onChange={(e) => {
                setSegment(e.target.value)
              }}
              required
            />
            <TextAreaField
              id="topic-description"
              name="description"
              label="主题说明"
              required
            />
          </>
        )}
        <code>Code · {path}</code>
        {path.length > 255 && <p role="alert">完整路径不能超过 255 个字符。</p>}
        {mutation.isError && (
          <RequestProblem title="主题保存失败" error={mutation.error} />
        )}
        <Button
          type="submit"
          loading={mutation.isPending}
          disabled={mutation.isPending || path.length > 255}
        >
          {move ? '确认移动' : '创建主题'}
        </Button>
      </form>
    </Dialog>
  )
}
