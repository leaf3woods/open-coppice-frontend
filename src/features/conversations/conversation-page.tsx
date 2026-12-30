import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { readApi, errorMessage } from '../../shared/api'
import { useDocumentTitle } from '../../shared/use-document-title'
import { Button } from '../../shared/ui/button'
import { buttonClassName } from '../../shared/ui/button-class'
import { TextAreaField, TextField } from '../../shared/ui/fields'
import { Alert, SkeletonRows } from '../../shared/ui/feedback'
import { Markdown } from '../../shared/ui/markdown'
import { Pagination } from '../../shared/ui/navigation'
import { useSession } from '../session/session-context'
import { RequestProblem } from '../session/session-problem'
import './conversation.css'

interface Summary {
  isDirect: boolean
  id: string
  title: string
  agentId: string
  agentName: string
  updatedUtc: string
}
interface Index {
  isDirect: boolean
  agentId?: string
  agentName?: string
  canSend: boolean
  items: { content: Summary[]; totalPages: number }
}
interface View {
  conversation: Summary
  revision: number
  busy: boolean
  interrupted: boolean
  messages: {
    position: number
    role: 'assistant' | 'user' | 'notice' | 'context'
    body: string
    sentUtc: string
  }[]
}

function stamp(utc: string) {
  return new Date(utc).toLocaleString('zh-CN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function ConversationPage() {
  const { session } = useSession()
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const member = params.get('agentId')
  const destination = member
    ? '/conversations?agentId=' + encodeURIComponent(member)
    : '/conversations'
  const [keyword, setKeyword] = useState('')
  const [query, setQuery] = useState('')
  const from = id ? null : params.get('from')
  const source = useQuery({
    queryKey: ['workspace', 'conversation', from],
    enabled: Boolean(from),
    queryFn: ({ signal }) =>
      readApi<View>('conversations/' + encodeURIComponent(from ?? ''), {
        token: session?.token ?? '',
        signal,
      }),
  })

  const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1)
  const token = session?.token ?? ''
  useDocumentTitle('个人对话')
  const index = useQuery<Index>({
    queryKey: ['workspace', 'conversations', member, page, query],
    placeholderData: (previous, prev) =>
      prev?.queryKey[2] === member ? previous : undefined,
    queryFn: ({ signal }) =>
      readApi<Index>(
        'conversations?pageSize=12&pageIndex=' +
          String(page - 1) +
          '&keyword=' +
          encodeURIComponent(query) +
          (member ? '&agentId=' + encodeURIComponent(member) : ''),
        { token, signal },
      ),
  })
  if (index.isError)
    return (
      <RequestProblem
        error={index.error}
        retry={() => {
          void index.refetch()
        }}
      />
    )
  if (!index.data) return <SkeletonRows label="读取对话…" rows={3} />
  if (from && source.isError) return <RequestProblem error={source.error} />
  if (from && !source.data)
    return <SkeletonRows label="读取接续背景…" rows={2} />
  if (
    from &&
    (source.data?.conversation.agentId !== index.data.agentId ||
      source.data?.conversation.isDirect !== index.data.isDirect)
  )
    return (
      <p>
        仅能在同一位成员的对话中接续。<Link to="/conversations">返回对话</Link>
      </p>
    )
  return (
    <section className="oc-page-frame oc-chat">
      <aside>
        <Link to={destination} className={buttonClassName('secondary')}>
          ＋ 新对话
        </Link>
        <form
          className="oc-chat__search"
          onSubmit={(event) => {
            event.preventDefault()
            setQuery(keyword.trim())
            const next = new URLSearchParams(params)
            next.delete('page')
            setParams(next)
          }}
        >
          <TextField
            id="search-chat"
            name="keyword"
            type="search"
            label="查找历史消息"
            optional
            maxLength={120}
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value)
            }}
          />
          <Button variant="secondary" type="submit">
            搜索
          </Button>
        </form>
        {member && (
          <Link className="oc-chat__continue" to="/conversations">
            全部对话
          </Link>
        )}
        <h2>{query ? '搜索结果' : '最近对话'}</h2>
        <nav aria-label="最近对话">
          {index.data.items.content.map((item) => (
            <Link
              key={item.id}
              aria-current={id === item.id ? 'page' : undefined}
              to={
                '/conversations/' +
                item.id +
                '?agentId=' +
                item.agentId +
                '&page=' +
                String(page)
              }
            >
              <strong>{item.title}</strong>
              <small>
                {item.agentName} · {stamp(item.updatedUtc)}
              </small>
            </Link>
          ))}
        </nav>
        {!index.data.items.content.length && (
          <p>
            {query
              ? '没有匹配的对话。'
              : '发送第一条消息后，对话会保存在这里。'}
          </p>
        )}
        <Pagination
          page={page}
          pages={index.data.items.totalPages}
          label="对话分页"
          href={(p) => {
            const next = new URLSearchParams(params)
            next.set('page', String(p))
            return '?' + next.toString()
          }}
        />
      </aside>
      <Chat
        key={id ?? 'new:' + (from ?? '') + ':' + (member ?? '')}
        source={from ? source.data : undefined}
        id={id}
        index={index.data}
        token={token}
      />
    </section>
  )
}

const handoffLimit = 8000

function clip(text: string, limit: number) {
  if (text.length <= limit) return text
  return text.slice(0, limit).replace(/[\uD800-\uDBFF]$/u, '')
}

function handoff(view: View) {
  const note = view.messages.filter((m) => m.role === 'context').at(-1)
  const noteBody = note?.body ?? ''
  const seed = clip(
    noteBody.length > 0 ? noteBody : '原对话：' + view.conversation.title,
    handoffLimit,
  )
  // Keep confirmed notes, then offer later messages for review rather than
  // silently treating the previous handoff as the latest conversation state.
  const recent = view.messages
    .filter(
      (m) =>
        m.position > (note?.position ?? 0) &&
        (m.role === 'user' || m.role === 'assistant'),
    )
    .slice(-4)
  const heading = '\n\n近期原始消息（待核对，非已确认决定）：'
  let remaining = handoffLimit - seed.length - heading.length
  const entries: string[] = []
  for (const message of recent.reverse()) {
    const prefix = '\n\n' + (message.role === 'user' ? '用户：' : '成员：')
    if (remaining <= prefix.length) break
    const entry =
      prefix + clip(message.body, Math.min(1800, remaining - prefix.length))
    entries.unshift(entry)
    remaining -= entry.length
  }
  return seed + (entries.length ? heading + entries.join('') : '')
}

function Chat({
  source,
  id,
  index,
  token,
}: {
  source: View | undefined
  id: string | undefined
  index: Index
  token: string
}) {
  const navigate = useNavigate()
  const client = useQueryClient()
  const [body, setBody] = useState('')
  const [draft, setDraft] = useState<string | undefined>(() =>
    source ? handoff(source) : undefined,
  )
  const [show, setShow] = useState(Boolean(source))
  const [newId] = useState(() => crypto.randomUUID())
  const target = id ?? newId
  const key = ['workspace', 'conversation', target]
  const log = useRef<HTMLDivElement>(null)
  const chat = useQuery({
    queryKey: key,
    enabled: Boolean(id),
    queryFn: ({ signal }) =>
      readApi<View>('conversations/' + target, { token, signal }),
    refetchInterval: (q) => (q.state.data?.busy ? 2000 : false),
  })
  const data = chat.data
  const saved =
    data?.messages.filter((m) => m.role === 'context').at(-1)?.body ?? ''
  const notes = draft ?? saved
  const sameRole = data?.conversation.isDirect === index.isDirect
  const name = data?.conversation.agentName ?? index.agentName
  const sending = useMutation({
    mutationFn: (value: string) =>
      readApi<View>('conversations/' + target + '/messages', {
        token,
        body: {
          body: value,
          context: draft,
          agentId: index.agentId,
          isDirect: index.isDirect,
          revision: data?.revision ?? 0,
        },
      }),
    onSettled: () => {
      void client.invalidateQueries({
        queryKey: ['workspace', 'conversations'],
      })
    },
    onError: () => {
      if (id) void chat.refetch()
    },
  })
  const pending = sending.isPending || data?.busy
  useEffect(() => {
    const el = log.current
    if (el) el.scrollTop = el.scrollHeight
  }, [data?.revision, pending])
  if (id && chat.isError)
    return (
      <RequestProblem
        error={chat.error}
        retry={() => {
          void chat.refetch()
        }}
      />
    )
  if (id && !data) return <SkeletonRows label="读取消息…" rows={4} />
  return (
    <div className="oc-chat__main">
      <header>
        <small>
          {name ?? '成员'} ·{' '}
          {(data?.conversation.isDirect ?? index.isDirect)
            ? '成员私聊'
            : '个人助理'}
        </small>
        <h1>
          {data?.conversation.title ?? (name ? '和' + name + '聊聊' : '新对话')}
        </h1>
        {id &&
          sameRole &&
          data.conversation.agentId === index.agentId &&
          !pending && (
            <Link
              className="oc-chat__continue"
              to={
                '/conversations?from=' +
                id +
                '&agentId=' +
                data.conversation.agentId
              }
            >
              带着背景另开对话 ↗
            </Link>
          )}
      </header>
      <div ref={log} className="oc-chat__log" role="log" aria-label="对话消息">
        {!id && !sending.isPending && index.agentId && (
          <p>从一个想法开始。你可以随时回来，接着这段对话聊下去。</p>
        )}
        {data?.messages.map((m) => (
          <article key={m.position} data-role={m.role}>
            <small>
              {m.role === 'user'
                ? '你'
                : m.role === 'notice'
                  ? '系统提示'
                  : m.role === 'context'
                    ? '你更新了接续背景'
                    : name}{' '}
              · <time dateTime={m.sentUtc}>{stamp(m.sentUtc)}</time>
            </small>
            {m.role === 'assistant' ? (
              <Markdown source={m.body} />
            ) : (
              <p>{m.body || '已清空'}</p>
            )}
          </article>
        ))}
        {sending.isPending && !data?.busy && (
          <article data-role="user">
            <small>你</small>
            <p>{sending.variables}</p>
          </article>
        )}
        {pending && <p role="status">{name} 正在回复…</p>}
        {data?.interrupted && (
          <Alert title="上次执行已中断">
            请先核实工具操作结果，再发送新消息。
          </Alert>
        )}
      </div>
      {!index.agentId ? (
        <p>
          {index.isDirect ? '成员当前不可用。' : '尚未委任个人助理。'}
          <Link to="/members">前往成员页</Link>
        </p>
      ) : data && (!sameRole || data.conversation.agentId !== index.agentId) ? (
        <p>
          {data.conversation.isDirect ? '成员职责已变化' : '助理已换任'}
          ，这段对话仅供查阅。
          <Link to="/conversations">开始新对话</Link>
        </p>
      ) : !index.canSend ? (
        <p>当前账号未启用站内托管执行，请联系管理员。</p>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const value = body.trim()
            if (!value || pending) return
            sending.mutate(value, {
              onSuccess: (view) => {
                client.setQueryData(key, view)
                setBody('')
                setDraft(undefined)
                setShow(false)
                if (!id)
                  void navigate(
                    '/conversations/' +
                      target +
                      '?agentId=' +
                      view.conversation.agentId,
                    { replace: true },
                  )
              },
            })
          }}
        >
          {sending.isError && (
            <Alert title="请核对最新对话后再发送">
              {errorMessage(sending.error)}
            </Alert>
          )}
          <Button
            aria-expanded={show}
            variant="quiet"
            onClick={() => {
              setShow(!show)
            }}
          >
            {show ? '收起接续背景' : notes ? '查看接续背景' : '添加接续背景'}
          </Button>
          {show && (
            <TextAreaField
              id="handoff"
              name="handoff"
              optional
              label="接续背景"
              hint={
                source
                  ? '仅带入下方文字。核对目标、决定和未决问题后，随第一条消息保存。'
                  : '记录已确认的目标与决定。随下一条消息保存，清空可停止带入。'
              }
              rows={5}
              maxLength={8000}
              value={notes}
              disabled={pending}
              onChange={(e) => {
                setDraft(e.target.value)
              }}
            />
          )}
          <TextAreaField
            name="message"
            id="chat-message"
            label={'发给' + (name ?? '助理')}
            rows={3}
            required
            disabled={pending}
            maxLength={16000}
            placeholder="输入消息…"
            value={body}
            onChange={(e) => {
              setBody(e.target.value)
            }}
            onKeyDown={(e) => {
              if (
                (e.ctrlKey || e.metaKey) &&
                e.key === 'Enter' &&
                !e.nativeEvent.isComposing
              )
                e.currentTarget.form?.requestSubmit()
            }}
          />
          <footer>
            <small>Ctrl / ⌘ + Enter 发送</small>
            <Button type="submit" disabled={!body.trim() || pending}>
              发送
            </Button>
          </footer>
        </form>
      )}
    </div>
  )
}
