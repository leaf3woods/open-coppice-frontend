import './agent-access.css'
import { useMutation } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { ApiError } from '../../shared/api'
import { Button } from '../../shared/ui/button'
import { SelectField } from '../../shared/ui/select-field'
import { Switch } from '../../shared/ui/fields'
import { Tag } from '../../shared/ui/controls'
import { Alert } from '../../shared/ui/feedback'
import { Dialog } from '../../shared/ui/overlays'
import { CredentialField } from '../../shared/ui/credential'
import { useToast } from '../../shared/ui/toast-context'
import { RequestProblem } from '../session/session-problem'
import { issueAgentKey, revokeAgentKey } from './teams-api'

type PanelStep = 'settings' | 'issued' | 'revoked'

const lifetimeOptions = [
  { value: '1', label: '1 小时' },
  { value: '24', label: '24 小时' },
  { value: '168', label: '7 天' },
  { value: '720', label: '30 天' },
]

export function AgentAccessPanel({
  teamId,
  agentId,
  name,
  token,
  enabled,
  leader,
  refreshing = false,
  refresh,
}: {
  teamId: string
  agentId: string
  name: string
  token: string
  enabled: boolean
  leader: boolean
  refreshing?: boolean
  refresh?: () => void
}) {
  const { notify } = useToast()
  const heading = useRef<HTMLHeadingElement>(null)
  const focusedBefore = useRef(false)
  const [step, setStep] = useState<PanelStep>('settings')
  const [hours, setHours] = useState('24')
  const [includePrivate, setIncludePrivate] = useState(false)
  const [recruit, setRecruit] = useState(false)
  const [confirm, setConfirm] = useState<'issue' | 'revoke' | null>(null)

  const issue = useMutation({
    retry: false,
    networkMode: 'always',
    gcTime: 0,
    mutationFn: () =>
      issueAgentKey(
        teamId,
        agentId,
        {
          lifetimeHours: Number(hours),
          includePrivate,
          ...(leader && recruit ? { allowRecruitment: true } : {}),
        },
        token,
      ),
    onSuccess: () => {
      setStep('issued')
      setConfirm(null)
      notify({ text: '凭证已签发，旧凭证已经失效。' })
    },
  })
  const revoke = useMutation({
    retry: false,
    networkMode: 'always',
    gcTime: 0,
    mutationFn: () => revokeAgentKey(teamId, agentId, token),
    onSuccess: () => {
      issue.reset()
      setStep('revoked')
      setConfirm(null)
      notify({ text: '授权已撤销，旧凭证无法再使用。' })
    },
  })

  useEffect(() => {
    if (!focusedBefore.current) {
      focusedBefore.current = true
      return
    }
    heading.current?.focus()
  }, [step])

  function finish() {
    setStep('settings')
    issue.reset()
    revoke.reset()
    setRecruit(false)
    setIncludePrivate(false)
    setHours('24')
  }

  const issued = issue.data
  const title =
    step === 'issued'
      ? '凭证已签发'
      : step === 'revoked'
        ? '授权已撤销'
        : '智能体授权'
  const intro =
    step === 'issued'
      ? '新凭证只显示一次。先保存到可信的终端，再继续。'
      : step === 'revoked'
        ? '旧凭证已经失效，使用它的服务将无法继续访问。'
        : `为 ${name} 签发 CLI 凭证。每个智能体同时只有一把有效凭证，重新签发会让旧凭证立即失效。`
  const hoursLabel =
    lifetimeOptions.find((option) => option.value === hours)?.label ??
    hours + ' 小时'
  const issueScope = [
    includePrivate ? '包含私有 Skill 和个人记忆' : '不含私人内容',
    leader && recruit ? '队长可以招募成员' : '只读访问',
  ].join('，')
  const staleRecruitment =
    leader &&
    recruit &&
    issue.error instanceof ApiError &&
    (issue.error.status === 400 || issue.error.status === 404)

  return (
    <section
      className="oc-access-panel"
      id="access"
      aria-labelledby="agent-access-title"
    >
      <header className="oc-access-panel__head">
        <div>
          <h2 id="agent-access-title" tabIndex={-1} ref={heading}>
            {title}
          </h2>
          <p>{intro}</p>
        </div>
        <Tag tone={leader ? 'leader' : 'default'}>
          {leader ? '队长授权' : '只读授权'}
        </Tag>
      </header>

      {step === 'settings' && (
        <>
          <div className="oc-access-panel__settings">
            <SelectField
              id="agent-key-lifetime"
              label="有效期"
              value={hours}
              options={lifetimeOptions}
              disabled={!enabled || refreshing}
              onChange={setHours}
              hint="到期后凭证会自动失效，需要重新签发。"
            />
            <Switch
              className="oc-switch--field"
              checked={includePrivate}
              disabled={!enabled || refreshing}
              onChange={setIncludePrivate}
              label={<strong>允许读取私人内容</strong>}
              description="此智能体的私有 Skill 和个人记忆。"
            />
            {leader && (
              <Switch
                className="oc-switch--field"
                checked={recruit}
                disabled={!enabled || refreshing}
                onChange={setRecruit}
                label={<strong>允许队长招募成员</strong>}
                description="授权期内，CLI 和托管私聊可以在本团队创建正式成员。换任或撤销凭证后停止招募。"
              />
            )}
          </div>
          {!enabled && (
            <Alert tone="info" title="此智能体已停用">
              停用状态下无法签发新凭证，现有凭证仍可撤销。
            </Alert>
          )}
          <div className="oc-access-panel__actions">
            <Button
              icon="key"
              disabled={!enabled || refreshing}
              loading={refreshing}
              onClick={() => {
                issue.reset()
                setConfirm('issue')
              }}
            >
              签发凭证
            </Button>
            <Button
              variant="quiet"
              className="oc-access-panel__revoke"
              onClick={() => {
                revoke.reset()
                setConfirm('revoke')
              }}
            >
              撤销凭证
            </Button>
          </div>
        </>
      )}

      {step === 'issued' && issued && (
        <>
          <Alert tone="success" title="凭证已签发">
            旧凭证已立即失效。请把凭证保存到可信终端，不要发送给对话或写进文章。
          </Alert>
          <CredentialField
            value={issued.key}
            allowRecruitment={issued.allowRecruitment}
            expiresAt={issued.expiresAt}
            includePrivate={issued.includePrivate}
          />
          <div className="oc-access-panel__actions">
            <Button onClick={finish}>完成</Button>
          </div>
        </>
      )}

      {step === 'revoked' && (
        <>
          <Alert tone="success" title="授权已撤销">
            旧凭证已经无法再使用。你可以返回授权设置，重新选择范围与有效期。
          </Alert>
          <div className="oc-access-panel__actions">
            <Button variant="secondary" onClick={finish}>
              返回授权设置
            </Button>
          </div>
        </>
      )}

      <Dialog
        open={confirm === 'issue'}
        onClose={() => {
          if (!issue.isPending) setConfirm(null)
        }}
        title="确认签发凭证？"
        description={`将为 ${name} 签发有效期为 ${hoursLabel} 的凭证，${issueScope}。签发后旧凭证立即失效。`}
        closeLabel="关闭签发确认"
        actions={
          <>
            <Button
              variant="quiet"
              disabled={issue.isPending}
              onClick={() => {
                setConfirm(null)
              }}
            >
              取消
            </Button>
            <Button
              disabled={staleRecruitment}
              loading={issue.isPending}
              onClick={() => {
                issue.mutate()
              }}
            >
              {issue.isPending ? '签发中…' : '确认签发'}
            </Button>
          </>
        }
      >
        {staleRecruitment && refresh ? (
          <Alert title="无法签发招募权限">
            只有当前队长可获得招募权限。这次没有签发，请刷新成员状态后再试。
            <Button
              variant="quiet"
              onClick={() => {
                setConfirm(null)
                issue.reset()
                refresh()
              }}
            >
              刷新成员状态
            </Button>
          </Alert>
        ) : (
          issue.isError && (
            <RequestProblem error={issue.error} title="凭证没有签发" />
          )
        )}
      </Dialog>

      <Dialog
        open={confirm === 'revoke'}
        onClose={() => {
          if (!revoke.isPending) setConfirm(null)
        }}
        title="确认撤销凭证？"
        description={`${name} 当前的凭证将立即失效，使用该凭证的服务将无法继续访问。`}
        closeLabel="关闭撤销确认"
        actions={
          <>
            <Button
              variant="quiet"
              disabled={revoke.isPending}
              onClick={() => {
                setConfirm(null)
              }}
            >
              取消
            </Button>
            <Button
              variant="danger"
              loading={revoke.isPending}
              onClick={() => {
                revoke.mutate()
              }}
            >
              {revoke.isPending ? '撤销中…' : '确认撤销'}
            </Button>
          </>
        }
      >
        {revoke.isError && (
          <RequestProblem error={revoke.error} title="凭证没有撤销" />
        )}
      </Dialog>
    </section>
  )
}
