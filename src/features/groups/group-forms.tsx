import './group-forms.css'
import { useState, type SubmitEvent } from 'react'
import { Link } from 'react-router'
import type { Group, GroupAgent, GroupFields } from './groups-api'
import { Button } from '../../shared/ui/button'
import { SelectField } from '../../shared/ui/select-field'
import { TextAreaField, TextField } from '../../shared/ui/fields'
import { RequestProblem } from '../session/session-problem'
import { responseDetail, type AgentFormPayload } from './agent-form-payload'

function fieldValue(fields: FormData, key: string) {
  const value = fields.get(key)
  return typeof value === 'string' ? value : ''
}

export function GroupForm({
  group,
  pending,
  error,
  submit,
  cancel,
}: {
  group?: Pick<
    Group,
    | 'name'
    | 'description'
    | 'workspace'
    | 'instructions'
    | 'projectRepositories'
  >
  pending: boolean
  error: unknown
  submit: (fields: GroupFields) => void
  cancel: string | (() => void)
}) {
  return (
    <form
      className="oc-group-form"
      onSubmit={(event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        const fields = new FormData(event.currentTarget)
        const name = fieldValue(fields, 'name').trim()
        if (!name || pending) return
        submit({
          name,
          instructions: fieldValue(fields, 'instructions').trim() || null,
          description: fieldValue(fields, 'description').trim() || null,
          workspace: fieldValue(fields, 'workspace').trim() || null,
          projectRepositories: fieldValue(fields, 'projectRepositories')
            .split(/\r?\n/)
            .map((value) => value.trim())
            .filter(Boolean),
        })
      }}
    >
      <TextField
        id="group-name"
        name="name"
        label="小组名称"
        required
        maxLength={200}
        pattern=".*\S.*"
        autoComplete="off"
        defaultValue={group?.name}
      />
      <TextField
        id="group-workspace"
        name="workspace"
        label="工作区"
        optional
        maxLength={1024}
        autoComplete="off"
        spellCheck={false}
        defaultValue={group?.workspace ?? ''}
        placeholder="例如 projects/release"
        hint="留空使用默认目录。也可选已有目录：填写绝对路径，或填写相对默认目录的路径。若宿主设置了允许范围，所选目录须在范围内。"
      />
      <TextAreaField
        id="group-project-repositories"
        name="projectRepositories"
        label="绑定项目"
        optional
        rows={3}
        maxLength={16000}
        defaultValue={group?.projectRepositories?.join('\n') ?? ''}
        placeholder="github.com/owner/repository"
        hint="每行一个 Git 仓库地址（HTTPS、SSH 或 host/owner/repo）。本地 CLI 新会话自动使用该小组组长，须先授权设备访问该组长。"
      />
      <TextAreaField
        id="group-description"
        name="description"
        label="描述"
        optional
        rows={4}
        maxLength={2000}
        defaultValue={group?.description ?? ''}
        hint="系统根据描述选择处理请求的小组。"
        placeholder="例如，负责后端服务开发、故障排查和发布审核。"
      />
      <TextAreaField
        id="group-instructions"
        name="instructions"
        label="小组工作要求"
        optional
        rows={5}
        maxLength={8000}
        defaultValue={group?.instructions ?? ''}
        hint="所有成员都会收到这些要求。可用 Markdown 写下共同遵守的流程和检查项。"
        placeholder="例如，评审数据库变更时，检查历史数据兼容性和回滚步骤。"
      />
      {Boolean(error) && <RequestProblem error={error} title="没能保存小组" />}
      <div className="oc-form-actions">
        <Button type="submit" loading={pending}>
          {pending ? '保存中…' : group ? '保存小组' : '创建小组'}
        </Button>
        {typeof cancel === 'string' ? (
          <Link className="oc-btn oc-btn--quiet" to={cancel}>
            <span className="oc-btn__label">取消</span>
          </Link>
        ) : (
          <Button
            variant="quiet"
            disabled={pending}
            onClick={() => {
              cancel()
            }}
          >
            取消
          </Button>
        )}
      </div>
    </form>
  )
}

const reasoningOptions = [
  { value: '', label: '使用宿主默认值' },
  { value: 'none', label: 'none' },
  { value: 'minimal', label: 'minimal' },
  { value: 'low', label: 'low' },
  { value: 'medium', label: 'medium' },
  { value: 'high', label: 'high' },
  { value: 'xhigh', label: 'xhigh' },
]

const detailOptions = [
  { value: '', label: '未设置' },
  { value: '1', label: '简洁' },
  { value: '2', label: '均衡' },
  { value: '3', label: '详细' },
]

export function AgentForm({
  agent,
  pending,
  error,
  submit,
  cancel,
  idPrefix = 'agent',
}: {
  agent?: GroupAgent
  pending: boolean
  error: unknown
  submit: (values: AgentFormPayload) => void
  cancel: () => void
  idPrefix?: string
}) {
  const preferences = agent?.preferences
  const [name, setName] = useState(agent?.name ?? '')
  const [profile, setProfile] = useState(agent?.profile ?? '')
  const [model, setModel] = useState(preferences?.model ?? '')
  const [reasoning, setReasoning] = useState(preferences?.reasoningEffort ?? '')
  const [language, setLanguage] = useState(preferences?.preferredLanguage ?? '')
  const [detail, setDetail] = useState(
    preferences?.responseDetail == null
      ? ''
      : String(preferences.responseDetail),
  )
  const [workingStyle, setWorkingStyle] = useState(
    preferences?.workingStyle ?? '',
  )

  function submitForm(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed || pending) return
    const payload: AgentFormPayload = {
      name: trimmed,
      profile: profile.trim(),
      preferences: {
        model: model.trim() || null,
        reasoningEffort: reasoning || null,
        preferredLanguage: language.trim() || null,
        responseDetail: responseDetail(detail),
        workingStyle: workingStyle.trim() || null,
      },
    }
    submit(payload)
  }

  return (
    <form className="oc-agent-form" onSubmit={submitForm}>
      <TextField
        id={`${idPrefix}-name`}
        name="name"
        label="显示名称"
        required
        maxLength={200}
        pattern=".*\S.*"
        autoComplete="off"
        value={name}
        onChange={(event) => {
          setName(event.target.value)
        }}
      />
      <TextAreaField
        id={`${idPrefix}-profile`}
        name="profile"
        label="个人档案（Markdown）"
        optional
        rows={7}
        maxLength={2000}
        value={profile}
        placeholder="描述身份、专业背景、性格与职责"
        onChange={(event) => {
          setProfile(event.target.value)
        }}
      />
      <div className="oc-agent-form__grid">
        <TextField
          id={`${idPrefix}-model`}
          name="model"
          label="模型"
          optional
          maxLength={128}
          pattern="\S+"
          autoComplete="off"
          spellCheck={false}
          value={model}
          placeholder="使用宿主默认模型"
          onChange={(event) => {
            setModel(event.target.value)
          }}
        />
        <SelectField
          id={`${idPrefix}-reasoning`}
          label="推理强度"
          value={reasoning}
          options={reasoningOptions}
          onChange={setReasoning}
        />
        <TextField
          id={`${idPrefix}-language`}
          name="preferredLanguage"
          label="首选语言"
          optional
          maxLength={35}
          autoComplete="off"
          value={language}
          placeholder="例如 zh-CN"
          onChange={(event) => {
            setLanguage(event.target.value)
          }}
        />
        <SelectField
          id={`${idPrefix}-detail`}
          label="回复详略"
          value={detail}
          options={detailOptions}
          onChange={setDetail}
        />
      </div>
      <TextAreaField
        id={`${idPrefix}-style`}
        name="workingStyle"
        label="工作风格"
        optional
        rows={4}
        maxLength={2000}
        value={workingStyle}
        placeholder="例如：先核对证据，再给出结论。"
        onChange={(event) => {
          setWorkingStyle(event.target.value)
        }}
      />
      {Boolean(error) && (
        <RequestProblem error={error} title="没能保存智能体" />
      )}
      <div className="oc-form-actions">
        <Button type="submit" loading={pending}>
          {pending ? '保存中…' : agent ? '保存智能体' : '创建智能体'}
        </Button>
        <Button variant="quiet" disabled={pending} onClick={cancel}>
          取消
        </Button>
      </div>
    </form>
  )
}
