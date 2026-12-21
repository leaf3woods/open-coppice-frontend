import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useDocumentTitle } from '../../shared/use-document-title'
import { BackLink } from '../../shared/ui/navigation'
import { Button } from '../../shared/ui/button'
import { Avatar, Tag } from '../../shared/ui/controls'
import { SkeletonRows } from '../../shared/ui/feedback'
import { Markdown } from '../../shared/ui/markdown'
import { orFallback } from '../../shared/text'
import { useToast } from '../../shared/ui/toast-context'
import { useSession } from '../session/session-context'
import { RequestProblem } from '../session/session-problem'
import { AgentProfileDetails } from './agent-profile-details'
import { AgentForm } from './group-forms'
import {
  assistantQuery,
  assistantPromptQuery,
  saveAssistant,
  type AgentProfile,
} from './groups-api'
import './groups.css'

export function AssistantPage() {
  useDocumentTitle('个人助理')
  const { session } = useSession()
  const token = session?.token ?? ''
  const client = useQueryClient()
  const { notify } = useToast()
  const [editing, setEditing] = useState(false)
  const query = assistantQuery(token)
  const assistant = useQuery(query)
  const agent = assistant.data?.agent
  const save = useMutation({
    mutationFn: (profile: AgentProfile | undefined) =>
      saveAssistant(token, profile),
    onSuccess: (data, profile) => {
      client.setQueryData(query.queryKey, data)
      setEditing(false)
      notify({ text: profile ? '助理资料已保存。' : '个人助理已创建。' })
    },
  })
  return (
    <section className="oc-page-frame oc-group-page oc-agent-page oc-assistant-page">
      <BackLink to="/groups">返回我的小组</BackLink>
      {assistant.isPending ? (
        <SkeletonRows label="正在加载个人助理…" rows={5} />
      ) : assistant.isError ? (
        <RequestProblem
          title="无法读取个人助理"
          error={assistant.error}
          retry={() => void assistant.refetch()}
        />
      ) : !agent ? (
        <section className="oc-panel">
          <header className="oc-panel__head">
            <div>
              <h1>个人助理</h1>
              <p>
                创建专属助理，陪你讨论想法、整理信息和跟进日常事务。无需加入小组。
              </p>
            </div>
          </header>
          {save.isError && (
            <RequestProblem title="无法创建助理" error={save.error} />
          )}
          <Button
            loading={save.isPending}
            onClick={() => {
              save.mutate(undefined)
            }}
          >
            创建个人助理
          </Button>
        </section>
      ) : (
        <>
          <header className="oc-panel oc-agent-head">
            <Avatar name={agent.name} size="large" />
            <div className="oc-agent-head__copy">
              <div className="oc-agent-head__title-row">
                <h1>{agent.name}</h1>
                <Tag tone="quiet">个人助理</Tag>
              </div>
              <Markdown
                source={orFallback(agent.profile, '还没有个人档案。')}
              />
            </div>
          </header>
          <section className="oc-panel">
            <header className="oc-panel__head">
              <div>
                <h2>{editing ? '编辑助理资料' : '资料与偏好'}</h2>
                <p>模型和推理强度留空时使用宿主默认值。</p>
              </div>
              {!editing && (
                <Button
                  variant="secondary"
                  icon="edit"
                  onClick={() => {
                    save.reset()
                    setEditing(true)
                  }}
                >
                  编辑助理
                </Button>
              )}
            </header>
            {editing ? (
              <AgentForm
                agent={agent}
                pending={save.isPending}
                error={save.error}
                submit={(payload) => {
                  save.mutate(payload)
                }}
                cancel={() => {
                  save.reset()
                  setEditing(false)
                }}
              />
            ) : (
              <AgentProfileDetails
                agent={agent}
                description="按已保存的私聊设置生成，包含可用的私有技能索引，省略渠道配置和对话历史。"
                previewQuery={assistantPromptQuery(token)}
              />
            )}
          </section>
        </>
      )}
    </section>
  )
}
