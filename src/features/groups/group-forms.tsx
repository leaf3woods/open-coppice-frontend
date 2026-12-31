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
  group?: Pick<Group, 'name' | 'description' | 'instructions' | 'projects'>
  pending: boolean
  error: unknown
  submit: (fields: GroupFields) => void
  cancel: string | (() => void)
}) {
  const [projects, setProjects] = useState(() =>
    (group?.projects ?? []).map((project, index) => ({
      key: project.id ?? String(index),
      project,
    })),
  )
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
          projects: projects.map(({ key, project }) => ({
            ...(project.id ? { id: project.id } : {}),
            name: fieldValue(fields, key + '-name').trim(),
            description:
              fieldValue(fields, key + '-description').trim() || null,
            instructions:
              fieldValue(fields, key + '-instructions').trim() || null,
            repositories: fieldValue(fields, key + '-repositories')
              .split(/\r?\n/)
              .map((line) => line.trim())
              .filter(Boolean),
          })),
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
      <section className="oc-project-list" aria-label="小组项目">
        <h3>项目</h3>
        <p>
          新对话根据主仓库识别项目，由已获设备授权的本组组长接手。每个仓库只能归属一个项目。
        </p>
        {projects.map(({ key, project }, index) => (
          <fieldset key={key} disabled={pending}>
            <legend>项目 {index + 1}</legend>
            <TextField
              id={key + '-name'}
              name={key + '-name'}
              label="项目名称"
              required
              pattern=".*\S.*"
              maxLength={200}
              defaultValue={project.name}
            />
            <TextAreaField
              id={key + '-repositories'}
              name={key + '-repositories'}
              label="Git 仓库"
              optional
              rows={3}
              maxLength={16416}
              defaultValue={project.repositories.join('\n')}
              placeholder="github.com/owner/repository"
              hint="每行一个地址，支持 HTTPS、SSH 或 host/owner/repo。请勿填写凭据。"
            />
            <TextAreaField
              id={key + '-description'}
              name={key + '-description'}
              label="项目描述"
              optional
              rows={2}
              maxLength={2000}
              defaultValue={project.description ?? ''}
            />
            <TextAreaField
              id={key + '-instructions'}
              name={key + '-instructions'}
              label="项目工作要求"
              optional
              rows={3}
              maxLength={8000}
              defaultValue={project.instructions ?? ''}
            />
            <Button
              type="button"
              variant="quiet"
              onClick={() => {
                setProjects(projects.filter((item) => item.key !== key))
              }}
            >
              移除项目
            </Button>
          </fieldset>
        ))}
        <Button
          type="button"
          variant="quiet"
          disabled={pending || projects.length >= 64}
          onClick={() => {
            setProjects([
              ...projects,
              {
                key: crypto.randomUUID(),
                project: {
                  name: '',
                  repositories: [],
                  description: null,
                  instructions: null,
                },
              },
            ])
          }}
        >
          添加项目
        </Button>
      </section>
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
