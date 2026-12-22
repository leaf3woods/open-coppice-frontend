import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type SubmitEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { readApi } from '../../shared/api'
import { Button } from '../../shared/ui/button'
import { TextField, TextAreaField } from '../../shared/ui/fields'
import { SelectField, type SelectOption } from '../../shared/ui/select-field'
import { Dialog } from '../../shared/ui/overlays'
import { useToast } from '../../shared/ui/toast-context'
import { RequestProblem } from '../session/session-problem'
import { publishArticleVersion, type KnowledgeSection } from './library-api'

interface Capabilities {
  createArticle: boolean
  publishArticle: boolean
  publishSkill: boolean
}
interface Draft {
  id: string
  pendingVersionId: string
}
export function KnowledgeAuthoring({
  section,
  token,
  topicId,
  topics,
}: {
  section: KnowledgeSection
  token: string
  topicId: string
  topics: SelectOption[]
}) {
  const access = useQuery({
    queryKey: ['workspace', 'knowledge', 'authoring'],
    queryFn: ({ signal }) =>
      readApi<Capabilities>('knowledge/authoring', { token, signal }),
  })
  const [open, setOpen] = useState(false)
  const allowed =
    section === 'articles'
      ? access.data?.createArticle
      : access.data?.publishSkill
  if (access.isError)
    return (
      <Button variant="quiet" onClick={() => void access.refetch()}>
        重试读取创作权限
      </Button>
    )
  if (!allowed) return null
  const title = section === 'articles' ? '添加文章' : '添加 Skill'
  return (
    <>
      <Button
        icon="plus"
        onClick={() => {
          setOpen(true)
        }}
      >
        {title}
      </Button>
      {open && (
        <Editor
          section={section}
          token={token}
          initialTopic={topicId}
          topics={topics}
          publish={!!access.data?.publishArticle}
          close={() => {
            setOpen(false)
          }}
        />
      )}
    </>
  )
}
function Editor({
  section,
  token,
  initialTopic,
  topics,
  publish,
  close,
}: {
  section: KnowledgeSection
  token: string
  initialTopic: string
  topics: SelectOption[]
  publish: boolean
  close: () => void
}) {
  const article = section === 'articles'
  const navigate = useNavigate()
  const client = useQueryClient()
  const { notify } = useToast()
  const [topic, setTopic] = useState(initialTopic)
  const [saved, setSaved] = useState<Draft | null>(null)
  const save = useMutation({
    mutationFn: async (form: FormData) => {
      const value = (key: string) => {
        const item = form.get(key)
        return typeof item === 'string' ? item.trim() : ''
      }
      const content = {
        title: value('title'),
        body: value('body'),
        topicIds: topic ? [topic] : [],
      }
      if (!article) {
        const id = await readApi<string>('skill/public', {
          token,
          body: {
            ...content,
            description: value('summary'),
            appliesWhen: value('appliesWhen'),
            changeSummary: '初次发布',
          },
        })
        return {
          url: '/skills/' + encodeURIComponent(id),
          message: '公共 Skill 已发布。',
        }
      }
      const draft =
        saved ??
        (await readApi<Draft>('forum/article', {
          token,
          body: { ...content, abstract: value('summary') },
        }))
      setSaved(draft)
      if (!publish)
        return {
          url:
            '/articles/' +
            encodeURIComponent(draft.id) +
            '?version=' +
            encodeURIComponent(draft.pendingVersionId),
          message: '草稿已保存，尚未发布。',
        }
      await publishArticleVersion(draft.id, draft.pendingVersionId, token)
      return {
        url: '/articles/' + encodeURIComponent(draft.id),
        message: '文章已发布。',
      }
    },
    onSuccess: async (result) => {
      void client.invalidateQueries({ queryKey: ['workspace', section] })
      notify({ text: result.message })
      close()
      await navigate(result.url)
    },
  })
  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!save.isPending) save.mutate(new FormData(event.currentTarget))
  }
  const label = article ? (publish ? '发布文章' : '保存草稿') : '发布公共 Skill'
  return (
    <Dialog
      open
      size="form"
      title={article ? '添加文章' : '添加 Skill'}
      description={
        article
          ? publish
            ? '以当前账号署名，直接写入知识库，不需要先创建讨论。'
            : '以你自己的身份保存草稿；当前账号没有公开发布权限。'
          : '公开分享可复用的经验。你是作者，不会代替任何智能体，也不会修改其私人 Skill。'
      }
      onClose={() => {
        if (!save.isPending) close()
      }}
    >
      <form onSubmit={submit} className="oc-knowledge-editor">
        <TextField
          id="author-title"
          name="title"
          label="标题"
          required
          maxLength={255}
          disabled={!!saved}
        />
        <TextAreaField
          id="author-summary"
          name="summary"
          label={article ? '摘要' : '说明'}
          required
          rows={2}
          disabled={!!saved}
        />
        <SelectField
          id="author-topic"
          label="主题"
          value={topic}
          disabled={!!saved}
          onChange={setTopic}
          options={[{ value: '', label: '不指定主题' }, ...topics]}
        />
        {!article && (
          <TextField
            id="author-applies"
            name="appliesWhen"
            label="适用场景"
            required
          />
        )}
        <TextAreaField
          id="author-body"
          name="body"
          label="正文（Markdown）"
          required
          minLength={article ? 100 : 1}
          rows={7}
          hint={
            article
              ? '正文至少 100 个字符。'
              : '说明在什么条件下，按什么步骤操作。'
          }
          disabled={!!saved}
        />
        {save.isError && (
          <RequestProblem
            error={save.error}
            title={saved ? '草稿已保存，但发布失败' : '未能保存'}
          />
        )}
        <div className="oc-form-actions">
          <Button type="submit" loading={save.isPending}>
            {saved ? '重试发布' : label}
          </Button>
          {saved ? (
            <Link
              to={
                '/articles/' +
                encodeURIComponent(saved.id) +
                '?version=' +
                encodeURIComponent(saved.pendingVersionId)
              }
            >
              查看已保存的草稿
            </Link>
          ) : (
            <Button variant="quiet" disabled={save.isPending} onClick={close}>
              取消
            </Button>
          )}
        </div>
      </form>
    </Dialog>
  )
}
