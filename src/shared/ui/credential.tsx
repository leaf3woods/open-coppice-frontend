import './credential.css'
import { useEffect, useId, useRef, useState } from 'react'
import { IconButton } from './button'
import { Tag } from './controls'
import { useToast } from './toast-context'

const expiryFormat = new Intl.DateTimeFormat('zh-CN', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

export function CredentialField({
  value,
  expiresAt,
  includePrivate,
  allowRecruitment,
  kind = 'credential',
  label = kind === 'pairing' ? '一次性配对码' : '新凭证',
}: {
  value: string
  expiresAt: string
  includePrivate?: boolean
  allowRecruitment?: boolean
  kind?: 'credential' | 'pairing'
  label?: string
}) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>(
    'idle',
  )
  const input = useRef<HTMLInputElement>(null)
  const id = useId()
  const expires = new Date(expiresAt)
  const pairing = kind === 'pairing'
  const subject = pairing ? '配对码' : '凭证'
  const { notify } = useToast()

  useEffect(() => {
    if (copyState !== 'copied') return
    const timer = window.setTimeout(() => {
      setCopyState('idle')
    }, 2200)
    return () => {
      window.clearTimeout(timer)
    }
  }, [copyState])

  async function copyCredential() {
    try {
      await navigator.clipboard.writeText(value)
      setCopyState('copied')
      notify({ text: subject + '已复制到剪贴板。' })
    } catch {
      input.current?.select()
      setCopyState('failed')
    }
  }

  return (
    <div className="oc-credential">
      <div className="oc-credential__field">
        <label className="oc-sr" htmlFor={id}>
          {label}
        </label>
        <input
          ref={input}
          className="oc-credential__input"
          id={id}
          readOnly
          value={value}
          autoComplete="off"
          spellCheck={false}
          onFocus={(event) => {
            event.currentTarget.select()
          }}
        />
        <IconButton
          icon={copyState === 'copied' ? 'check' : 'copy'}
          label={copyState === 'copied' ? '已复制' : '复制' + subject}
          tone={copyState === 'copied' ? 'success' : 'default'}
          onClick={() => {
            void copyCredential()
          }}
        />
      </div>
      <div className="oc-credential__meta">
        <Tag tone="leader">
          {Number.isNaN(expires.valueOf())
            ? '有效期未知'
            : '有效期至 ' + expiryFormat.format(expires)}
        </Tag>
        {!pairing && (
          <>
            <Tag>{allowRecruitment ? '可招募成员' : '只读'}</Tag>
            <Tag tone="quiet">
              {includePrivate ? '含私人内容' : '不含私人内容'}
            </Tag>
          </>
        )}
        <Tag tone="quiet">仅显示一次</Tag>
      </div>
      <p className="oc-field__hint">
        在可信终端运行{' '}
        <code>{pairing ? 'coppice device pair' : 'coppice auth login'}</code>
        ，按提示粘贴{subject}。不要发给对话或放进命令参数。
      </p>
      {copyState === 'failed' && (
        <p className="oc-field__error" role="alert">
          无法自动复制，请手动选中上方{subject}。
        </p>
      )}
      <span className="oc-sr" role="status" aria-live="polite">
        {copyState === 'copied' ? subject + '已复制' : ''}
      </span>
    </div>
  )
}
