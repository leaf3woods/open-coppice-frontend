import { Link } from 'react-router'
import { RequestProblem } from '../library/request-problem'
import type {
  AgentCredentials,
  AgentProfile,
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
  team?: Pick<Team, 'name' | 'description'>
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
      {error && <RequestProblem error={error} />}
      <div className="team-actions">
        <button className="button" type="submit" disabled={pending}>
          {pending ? '保存中…' : team ? '保存 Team' : '创建 Team'}
        </button>
        {typeof cancel === 'string' ? (
          <Link to={cancel} className="text-link">
            取消
          </Link>
        ) : (
          <button
            type="button"
            className="text-link"
            onClick={cancel}
            disabled={pending}
          >
            取消
          </button>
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
        const username = field(fields, 'username').trim()
        const password = field(fields, 'password')
        if (!pending && username && password.trim()) {
          submit({
            username,
            password,
            name: field(fields, 'name').trim() || null,
          })
        }
      }}
    >
      <label>
        登录用户名
        <input
          name="username"
          required
          pattern=".*\S.*"
          maxLength={200}
          autoComplete="off"
        />
      </label>
      <label>
        初始密码
        <input
          name="password"
          type="password"
          required
          pattern=".*\S.*"
          autoComplete="new-password"
        />
      </label>
      <label>
        显示名称（选填）
        <input name="name" maxLength={200} />
      </label>
      {error && <RequestProblem error={error} />}
      <div className="team-actions">
        <button className="button" type="submit" disabled={pending}>
          {pending ? '创建中…' : '创建 Agent'}
        </button>
        <Link to={back} className="text-link">
          取消
        </Link>
      </div>
    </form>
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
        const detail = Number(field(fields, 'responseDetail'))
        if (!pending && name) {
          submit({
            name,
            preferences: {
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
        <button className="button" type="submit" disabled={pending}>
          {pending ? '保存中…' : '保存 Agent'}
        </button>
        <button
          type="button"
          className="text-link"
          onClick={cancel}
          disabled={pending}
        >
          取消
        </button>
      </div>
    </form>
  )
}
