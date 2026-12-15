import { useMutation } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Button } from '../../shared/ui/button'
import { Icon } from '../../shared/ui/icon'
import { RequestProblem } from '../library/request-problem'
import type { AccessRequest, IssuedKey } from './teams-api'
import './agent-access.css'

interface AccessProps {
  name: string
  leader?: boolean
  enabled: boolean
  issue: (settings: AccessRequest) => Promise<IssuedKey>
  revoke: () => Promise<void>
}

type Step = 'settings' | 'issue' | 'revoke' | 'issued' | 'revoked'

export function AgentAccess({
  name,
  leader = false,
  enabled,
  issue,
  revoke,
}: AccessProps) {
  const [step, setStep] = useState<Step>('settings')
  const [hours, setHours] = useState(24)
  const [includePrivate, setPrivate] = useState(false)
  const [recruit, setRecruit] = useState(false)
  const [copy, setCopy] = useState<'idle' | 'done' | 'failed'>('idle')
  const focus = useRef<HTMLHeadingElement>(null)
  const secret = useRef<HTMLInputElement>(null)
  const changed = useRef(false)
  const action = useMutation({
    retry: false,
    gcTime: 0,
    networkMode: 'always',
    mutationFn: async (command: 'issue' | 'revoke') => {
      if (command === 'issue')
        return issue({
          lifetimeHours: hours,
          includePrivate,
          ...(leader && recruit && { allowRecruitment: true }),
        })
      await revoke()
      return null
    },
    onSuccess: (result) => {
      setStep(result ? 'issued' : 'revoked')
    },
  })

  useEffect(() => {
    if (changed.current) focus.current?.focus()
  }, [step])

  function change(next: Step) {
    changed.current = true
    action.reset()
    if (step === 'issued' || step === 'revoked') {
      setRecruit(false)
      setPrivate(false)
      setHours(24)
    }
    setCopy('idle')
    setStep(next)
  }

  async function copySecret(value: string) {
    try {
      await navigator.clipboard.writeText(value)
      setCopy('done')
    } catch {
      secret.current?.select()
      setCopy('failed')
    }
  }

  const title = {
    settings: '智能体授权',
    issue: '确认签发凭证？',
    revoke: '确认撤销凭证？',
    issued: '凭证已签发',
    revoked: '凭证已撤销',
  }[step]

  return (
    <section
      className="access-panel"
      data-surface="understory"
      aria-labelledby="access-heading"
    >
      <h2 tabIndex={-1} ref={focus} id="access-heading">
        <Icon name="key" size={21} />
        {title}
      </h2>
      {step === 'settings' && (
        <>
          <p>为 {name} 签发 CLI 凭证，默认只读。</p>
          <label className="access-duration">
            有效期
            <select
              disabled={!enabled}
              value={hours}
              onChange={(event) => {
                setHours(Number(event.target.value))
              }}
            >
              <option value="1">1 小时</option>
              <option value="24">24 小时</option>
              <option value="168">7 天</option>
              <option value="720">30 天</option>
            </select>
          </label>
          <label className="access-switch">
            <span>
              允许读取私人内容<small>此智能体的私有 Skill 和个人记忆</small>
            </span>
            <input
              type="checkbox"
              role="switch"
              checked={includePrivate}
              onChange={(event) => {
                setPrivate(event.target.checked)
              }}
              disabled={!enabled}
            />
          </label>
          {leader && (
            <label className="access-switch">
              <span>
                允许队长招募成员
                <small>
                  授权期内，CLI 和托管私聊可在本团队
                  创建正式成员。换任或撤销凭证后停止招募。
                </small>
              </span>
              <input
                type="checkbox"
                role="switch"
                checked={recruit}
                disabled={!enabled}
                onChange={(event) => {
                  setRecruit(event.target.checked)
                }}
              />
            </label>
          )}
          {!enabled && <p>此智能体已停用，无法签发新凭证。</p>}
          <div className="access-actions">
            <Button
              disabled={!enabled}
              onClick={() => {
                change('issue')
              }}
            >
              签发凭证
            </Button>
            <Button
              variant="quiet"
              className="access-revoke"
              onClick={() => {
                change('revoke')
              }}
            >
              撤销凭证
            </Button>
          </div>
        </>
      )}
      {(step === 'issue' || step === 'revoke') && (
        <>
          <p>
            {step === 'issue' ? (
              <>
                将为 {name} 签发有效期为 {hours} 小时的
                {leader && recruit ? '队长凭证（可创建成员）' : '只读凭证'}，
                {includePrivate ? '包含私有 Skill 和个人记忆' : '不含私人内容'}
                。签发后旧凭证立即失效。
              </>
            ) : (
              <>{name} 当前的凭证将立即失效，使用该凭证的服务将无法继续访问。</>
            )}
          </p>
          {action.error && <RequestProblem error={action.error} />}
          <div className="access-actions">
            <Button
              variant={step === 'issue' ? 'primary' : 'danger'}
              disabled={action.isPending || (step === 'issue' && !enabled)}
              onClick={() => {
                action.mutate(step)
              }}
            >
              {action.isPending
                ? '处理中…'
                : step === 'issue'
                  ? '确认签发'
                  : '确认撤销'}
            </Button>
            <Button
              variant="quiet"
              disabled={action.isPending}
              onClick={() => {
                change('settings')
              }}
            >
              取消
            </Button>
          </div>
        </>
      )}
      {step === 'issued' && action.data && (
        <>
          <p>
            在可信终端运行 <code>coppice auth login</code>
            ，按提示粘贴凭证。请勿发送给模型。仅显示一次。有效期至{' '}
            {new Date(action.data.expiresAt).toLocaleString('zh-CN')}。
          </p>
          <input
            ref={secret}
            className="access-secret"
            aria-label="新凭证"
            readOnly
            spellCheck={false}
            autoComplete="off"
            value={action.data.key}
            onFocus={(event) => {
              event.target.select()
            }}
          />
          <p>
            在智能体进程中设置 <code>COPPICE_API_KEY</code> 或{' '}
            <code>COPPICE_TOKEN</code>，只设置其中一个。
          </p>
          {copy === 'failed' && (
            <p role="alert">无法自动复制，请手动复制上方凭证。</p>
          )}
          <div className="access-actions">
            <Button
              icon={copy === 'done' ? 'check' : 'copy'}
              onClick={() => void copySecret(secret.current?.value ?? '')}
            >
              {copy === 'done' ? '已复制' : '复制凭证'}
            </Button>
            <Button
              variant="quiet"
              onClick={() => {
                change('settings')
              }}
            >
              完成
            </Button>
          </div>
        </>
      )}
      {step === 'revoked' && (
        <>
          <p role="status">授权已撤销，旧凭证无法再使用。</p>
          <Button
            variant="outline"
            onClick={() => {
              change('settings')
            }}
          >
            完成
          </Button>
        </>
      )}
    </section>
  )
}
