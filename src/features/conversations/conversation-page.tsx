import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { readApi, errorMessage } from '../../shared/api'
import { useDocumentTitle } from '../../shared/use-document-title'
import { Button } from '../../shared/ui/button'
import { buttonClassName } from '../../shared/ui/button-class'
import { TextAreaField } from '../../shared/ui/fields'
import { Alert, SkeletonRows } from '../../shared/ui/feedback'
import { Markdown } from '../../shared/ui/markdown'
import { Pagination } from '../../shared/ui/navigation'
import { useSession } from '../session/session-context'
import { RequestProblem } from '../session/session-problem'
import './conversation.css'

interface Summary {
  id: string
  title: string
  assistantId: string
  assistantName: string
  updatedUtc: string
}
interface Index {
  assistantId?: string
  assistantName?: string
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
    role: 'assistant' | 'user' | 'notice'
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
  const [params] = useSearchParams()
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1)
  const token = session?.token ?? ''
  useDocumentTitle('个人对话')
  const index = useQuery({
    queryKey: ['workspace', 'conversations', page],
    queryFn: ({ signal }) =>
      readApi<Index>(
        'conversations?pageSize=12&pageIndex=' + String(page - 1),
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
  return (
    <section className="oc-page-frame oc-chat">
      <aside>
        <Link to="/conversations" className={buttonClassName('secondary')}>
          ＋ 新对话
        </Link>
        <h2>最近对话</h2>
        <nav aria-label="最近对话">
          {index.data.items.content.map((item) => (
            <Link
              key={item.id}
              aria-current={id === item.id ? 'page' : undefined}
              to={'/conversations/' + item.id + '?page=' + String(page)}
            >
              <strong>{item.title}</strong>
              <small>
                {item.assistantName} · {stamp(item.updatedUtc)}
              </small>
            </Link>
          ))}
        </nav>
        {!index.data.items.content.length && (
          <p>发送第一条消息后，对话会保存在这里。</p>
        )}
        <Pagination
          page={page}
          pages={index.data.items.totalPages}
          label="对话分页"
          href={(p) => '?page=' + String(p)}
        />
      </aside>
      <Chat key={id ?? 'new'} id={id} index={index.data} token={token} />
    </section>
  )
}

function Chat({
  id,
  index,
  token,
}: {
  id: string | undefined
  index: Index
  token: string
}) {
  const navigate = useNavigate()
  const client = useQueryClient()
  const [body, setBody] = useState('')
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
  const name = data?.conversation.assistantName ?? index.assistantName
  const sending = useMutation({
    mutationFn: (value: string) =>
      readApi<View>('conversations/' + target + '/messages', {
        token,
        body: {
          body: value,
          assistantId: index.assistantId,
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
        <small>个人助理 · 私人对话</small>
        <h1>
          {data?.conversation.title ?? (name ? '和' + name + '聊聊' : '新对话')}
        </h1>
      </header>
      <div ref={log} className="oc-chat__log" role="log" aria-label="对话消息">
        {!id && !sending.isPending && index.assistantId && (
          <p>从一个想法开始。你可以随时回来，接着这段对话聊下去。</p>
        )}
        {data?.messages.map((m) => (
          <article key={m.position} data-role={m.role}>
            <small>
              {m.role === 'user'
                ? '你'
                : m.role === 'notice'
                  ? '系统提示'
                  : name}{' '}
              · <time dateTime={m.sentUtc}>{stamp(m.sentUtc)}</time>
            </small>
            {m.role === 'assistant' ? (
              <Markdown source={m.body} />
            ) : (
              <p>{m.body}</p>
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
      {!index.assistantId ? (
        <p>
          请先到<Link to="/members">成员</Link>页面委任个人助理。
        </p>
      ) : data && data.conversation.assistantId !== index.assistantId ? (
        <p>
          助理已换任，这段对话仅供查阅。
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
                if (!id)
                  void navigate('/conversations/' + target, { replace: true })
              },
            })
          }}
        >
          {sending.isError && (
            <Alert title="请核对最新对话后再发送">
              {errorMessage(sending.error)}
            </Alert>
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
