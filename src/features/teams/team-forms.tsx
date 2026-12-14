import { Button } from '../../shared/ui/button'
import { Link } from 'react-router'
import { RequestProblem } from '../library/request-problem'
import type {
  AgentCredentials,
  AgentProfile,
  AgentPreferences,
  TeamAgent,
  TeamFields,
  Team,
} from './teams-api'

interface MutationForm<T> {
  pending: boolean
  error: Error | null
  submit: (data: T) => void
}

function field(fields: FormData, key: string) {
  const value = fields.get(key)
  return typeof value === 'string' ? value : ''
}

export function TeamForm({
  team,
  pending,
  error,
  submit,
  cancel,
}: MutationForm<TeamFields> & {
  team?: Pick<Team, 'name' | 'description' | 'workspace'>
  cancel: string | (() => void)
}) {
  return (
    <form
      className="stack-form team-form"
      onSubmit={(event) => {
        event.preventDefault()
        const fields = new FormData(event.currentTarget)
        const name = field(fields, 'name').trim()
        if (!pending && name)
          submit({
            name,
            description: field(fields, 'description').trim() || null,
            workspace: field(fields, 'workspace').trim() || null,
          })
      }}
    >
      <label>
        Team 名称
        <input
          name="name"
          required
          pattern=".*\S.*"
          maxLength={200}
          defaultValue={team?.name}
        />
      </label>
      <label>
        描述（选填）
        <textarea
          name="description"
          rows={4}
          maxLength={2000}
          defaultValue={team?.description ?? ''}
        />
      </label>
      <label>
        工作区（选填）
        <input
          name="workspace"
          maxLength={1024}
          defaultValue={team?.workspace ?? ''}
          aria-describedby="workspace-help"
          placeholder="例如 projects/release"
        />
      </label>
      <p id="workspace-help" className="text-sm text-muted">
        填写相对宿主工作目录的路径，或宿主允许的绝对路径。留空使用默认目录。
      </p>
      {error && <RequestProblem error={error} />}
      <div className="team-actions">
        <Button type="submit" disabled={pending}>
          {pending ? '保存中…' : team ? '保存 Team' : '创建 Team'}
        </Button>
        {typeof cancel === 'string' ? (
          <Link to={cancel} className="text-link">
            取消
          </Link>
        ) : (
          <Button variant="quiet" onClick={cancel} disabled={pending}>
            取消
          </Button>
        )}
      </div>
    </form>
  )
}

export function AgentCredentialsForm({
  pending,
  error,
  submit,
  back,
}: MutationForm<AgentCredentials> & { back: string }) {
  return (
    <form
      className="stack-form team-form"
      onSubmit={(event) => {
        event.preventDefault()
        const fields = new FormData(event.currentTarget)
        const name = field(fields, 'name').trim()
        const description = field(fields, 'description').trim()
        if (!pending && name) {
          submit({
            name,
            preferences: runtimeFields(fields),
            ...(description && { description }),
          })
        }
      }}
    >
      <label>
        显示名称
        <input name="name" required pattern=".*\S.*" maxLength={200} />
      </label>
      <AgentDescription />
      <RuntimeFields />
      {error && <RequestProblem error={error} />}
      <div className="team-actions">
        <Button type="submit" disabled={pending}>
          {pending ? '创建中…' : '创建 Agent'}
        </Button>
        <Link to={back} className="text-link">
          取消
        </Link>
      </div>
    </form>
  )
}

function runtimeFields(fields: FormData) {
  return {
    model: field(fields, 'model').trim() || null,
    reasoningEffort: field(fields, 'reasoningEffort') || null,
  }
}

function RuntimeFields({ initial }: { initial?: AgentPreferences }) {
  return (
    <>
      <label>
        模型（选填）
        <input
          name="model"
          maxLength={128}
          pattern="\S+"
          defaultValue={initial?.model ?? ''}
          placeholder="使用宿主默认模型"
        />
      </label>
      <label>
        推理强度
        <select
          name="reasoningEffort"
          defaultValue={initial?.reasoningEffort ?? ''}
        >
          <option value="">使用宿主默认值</option>
          {['none', 'minimal', 'low', 'medium', 'high', 'xhigh'].map(
            (level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ),
          )}
        </select>
      </label>
    </>
  )
}

function AgentDescription({ initial = '' }: { initial?: string }) {
  return (
    <label>
      职责简介（选填）
      <textarea
        rows={3}
        maxLength={2000}
        name="description"
        defaultValue={initial}
        placeholder="说明擅长的工作，帮助队长分派任务"
      />
    </label>
  )
}

const detailLabels = { 1: '简洁', 2: '均衡', 3: '详细' } as const

export function AgentProfileValues({ agent }: { agent: TeamAgent }) {
  const { preferredLanguage, responseDetail, workingStyle } = agent.preferences
  return (
    <dl className="agent-profile-values">
      <div>
        <dt>账号状态</dt>
        <dd>{agent.isEnabled ? '已启用' : '已停用'}</dd>
      </div>
      <div>
        <dt>模型</dt>
        <dd>{agent.preferences.model ?? '宿主默认'}</dd>
      </div>
      <div>
        <dt>推理强度</dt>
        <dd>{agent.preferences.reasoningEffort ?? '宿主默认'}</dd>
      </div>
      <div>
        <dt>首选语言</dt>
        <dd>{preferredLanguage ?? '未设置'}</dd>
      </div>
      <div>
        <dt>回复详略</dt>
        <dd>{responseDetail ? detailLabels[responseDetail] : '未设置'}</dd>
      </div>
      <div>
        <dt>工作风格</dt>
        <dd>{workingStyle ?? '未设置'}</dd>
      </div>
    </dl>
  )
}

export function AgentProfileForm({
  agent,
  pending,
  error,
  submit,
  cancel,
}: MutationForm<AgentProfile> & { agent: TeamAgent; cancel: () => void }) {
  const prefs = agent.preferences
  return (
    <form
      className="stack-form team-form"
      onSubmit={(event) => {
        event.preventDefault()
        const fields = new FormData(event.currentTarget)
        const name = field(fields, 'name').trim()
        const description = field(fields, 'description').trim()
        const detail = Number(field(fields, 'responseDetail'))
        if (!pending && name) {
          submit({
            name,
            ...(description !== (agent.description ?? '') && { description }),
            preferences: {
              ...runtimeFields(fields),
              preferredLanguage:
                field(fields, 'preferredLanguage').trim() || null,
              responseDetail:
                detail === 1 || detail === 2 || detail === 3 ? detail : null,
              workingStyle: field(fields, 'workingStyle').trim() || null,
            },
          })
        }
      }}
    >
      <label>
        显示名称
        <input
          name="name"
          required
          pattern=".*\S.*"
          maxLength={200}
          defaultValue={agent.name}
        />
      </label>
      <AgentDescription initial={agent.description ?? ''} />
      <RuntimeFields initial={prefs} />
      <label>
        首选语言
        <input
          name="preferredLanguage"
          maxLength={35}
          placeholder="例如 zh-CN"
          defaultValue={prefs.preferredLanguage ?? ''}
        />
      </label>
      <label>
        回复详略
        <select name="responseDetail" defaultValue={prefs.responseDetail ?? ''}>
          <option value="">未设置</option>
          {Object.entries(detailLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label>
        工作风格
        <textarea
          name="workingStyle"
          rows={4}
          maxLength={2000}
          defaultValue={prefs.workingStyle ?? ''}
        />
      </label>
      {error && <RequestProblem error={error} />}
      <div className="team-actions">
        <Button type="submit" disabled={pending}>
          {pending ? '保存中…' : '保存 Agent'}
        </Button>
        <Button variant="quiet" onClick={cancel} disabled={pending}>
          取消
        </Button>
      </div>
    </form>
  )
}
