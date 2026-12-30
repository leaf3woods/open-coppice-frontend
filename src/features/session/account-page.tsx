import { useMutation, useQuery } from '@tanstack/react-query'
import { useState, type SubmitEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { ApiError, errorMessage, readApi } from '../../shared/api'
import { useDocumentTitle } from '../../shared/use-document-title'
import { Button } from '../../shared/ui/button'
import { TextField } from '../../shared/ui/fields'
import { Alert } from '../../shared/ui/feedback'
import { useSession } from './session-context'
import { RequestProblem } from './session-problem'
import './account.css'

interface Captcha {
  id: string
  type: string
  image: string
}

const loginCaptcha =
  import.meta.env.VITE_LOGIN_CAPTCHA === undefined
    ? import.meta.env.PROD
    : import.meta.env.VITE_LOGIN_CAPTCHA === 'true'

function safeNext(value: string | null) {
  if (value === '/account/devices' || value === '/account/devices?pair=true') {
    return value
  }
  if (
    value &&
    /^\/(topics|discussions|articles|skills|conversations|groups|members)(?:\/|\?|$)/.test(
      value,
    ) &&
    !value.includes('\\')
  ) {
    return value
  }
  return '/topics'
}

function AccountForm({ register }: { register: boolean }) {
  const { session, saveSession, expired } = useSession()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [answer, setAnswer] = useState('')
  const [registered, setRegistered] = useState(false)
  const search = params.size ? '?' + params.toString() : ''
  const next = safeNext(params.get('next'))
  const needsCaptcha = register || loginCaptcha
  const title = register ? '注册账号' : '登录'
  useDocumentTitle(title)

  const captcha = useQuery({
    queryKey: ['captcha', register],
    queryFn: ({ signal }) => readApi<Captcha>('home/captcha', { signal }),
    enabled: needsCaptcha && !session && !registered,
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })

  const submitAccount = useMutation({
    gcTime: 0,
    mutationFn: async (body: object) => {
      if (register) {
        await readApi<{ id: string }>('home/register', { body })
        return null
      }
      const token = await readApi<unknown>('home/login', { body })
      if (typeof token !== 'string' || !token) {
        throw new ApiError(502, '服务返回了无效的登录凭证。')
      }
      return token
    },
    onError: () => {
      if (needsCaptcha) {
        setAnswer('')
        void captcha.refetch()
      }
    },
  })

  if (session) return <Navigate to={next} replace />

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (
      submitAccount.isPending ||
      (needsCaptcha && (!captcha.data || captcha.isFetching))
    ) {
      return
    }
    const fields = new FormData(event.currentTarget)
    const usernameValue = fields.get('username')
    const passwordValue = fields.get('password')
    if (
      typeof usernameValue !== 'string' ||
      !usernameValue.trim() ||
      typeof passwordValue !== 'string'
    ) {
      return
    }
    const challenge =
      needsCaptcha && captcha.data
        ? {
            captcha: {
              id: captcha.data.id,
              type: captcha.data.type,
              answer: answer.trim(),
            },
          }
        : {}
    submitAccount.mutate(
      { username: usernameValue.trim(), password: passwordValue, ...challenge },
      {
        onSuccess(token) {
          submitAccount.reset()
          if (token) {
            saveSession({ token, username: usernameValue.trim() })
            void navigate(next, { replace: true })
          } else {
            setRegistered(true)
          }
        },
      },
    )
  }

  const panelTitle = registered
    ? '注册成功'
    : register
      ? '创建一个账号'
      : '继续你的工作'
  const panelIntro = registered
    ? '账号已经准备好。登录后即可浏览知识库、参与讨论和管理小组。'
    : register
      ? '用户名和密码用于登录。验证码用于确认这是一次由你发起的注册。'
      : '登录后继续阅读、回复讨论，或者回到你的小组运行面。'
  const error =
    submitAccount.error instanceof ApiError &&
    submitAccount.error.status === 401
      ? '用户名、密码或验证码不正确。'
      : submitAccount.error
        ? errorMessage(submitAccount.error)
        : null

  return (
    <section className="oc-page-frame oc-auth">
      <div className="oc-module">
        <header className="oc-module__intro oc-auth__intro">
          <h1>{register ? '注册' : '登录'}</h1>
          <p>
            {register
              ? '注册后可以浏览知识库、参与讨论，并管理自己的小组与智能体。'
              : '登录 Open Coppice，继续阅读、参与讨论，或者回到你的小组运行面。'}
          </p>
        </header>

        <div className="oc-module__body">
          <div className="oc-auth__panel">
            <nav className="oc-auth__switch" aria-label="账号入口">
              <Link
                to={{ pathname: '/login', search }}
                aria-current={!register ? 'page' : undefined}
              >
                登录
              </Link>
              <Link
                to={{ pathname: '/register', search }}
                aria-current={register ? 'page' : undefined}
              >
                注册账号
              </Link>
            </nav>

            {expired && !register && (
              <Alert title="登录状态已失效">
                请重新登录，完成后会回到刚才的页面。
              </Alert>
            )}
            <header className="oc-auth__panel-head">
              <h2>{panelTitle}</h2>
              <p>{panelIntro}</p>
            </header>

            {registered ? (
              <div className="oc-auth__success">
                <Alert tone="success" title="注册成功">
                  现在用刚创建的账号登录。
                </Alert>
                <Link className="oc-btn" to={{ pathname: '/login', search }}>
                  <span className="oc-btn__label">去登录</span>
                </Link>
              </div>
            ) : (
              <form className="oc-auth__form" onSubmit={submit}>
                <TextField
                  id="account-username"
                  name="username"
                  label="用户名"
                  required
                  maxLength={200}
                  autoComplete="username"
                  spellCheck={false}
                />
                <TextField
                  id="account-password"
                  name="password"
                  label="密码"
                  type="password"
                  required
                  maxLength={256}
                  autoComplete={register ? 'new-password' : 'current-password'}
                />

                {needsCaptcha && (
                  <div className="oc-auth__captcha">
                    <TextField
                      id="account-captcha"
                      name="captcha"
                      label="验证码"
                      required
                      maxLength={20}
                      autoComplete="off"
                      spellCheck={false}
                      value={answer}
                      onChange={(event) => {
                        setAnswer(event.target.value)
                      }}
                    />
                    {captcha.isError ? (
                      <RequestProblem
                        error={captcha.error}
                        retry={() => void captcha.refetch()}
                        title="验证码没有加载"
                      />
                    ) : (
                      <div className="oc-auth__challenge">
                        {captcha.data?.image.startsWith('data:image/') ? (
                          <img
                            src={captcha.data.image}
                            alt="图形验证码"
                            width={150}
                            height={50}
                          />
                        ) : (
                          <span className="oc-auth__challenge-empty">
                            {captcha.isFetching
                              ? '正在获取验证码…'
                              : '验证码不可用'}
                          </span>
                        )}
                        <Button
                          variant="quiet"
                          disabled={captcha.isFetching}
                          onClick={() => {
                            setAnswer('')
                            void captcha.refetch()
                          }}
                        >
                          {captcha.isFetching ? '获取中…' : '换一张'}
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {error && <Alert title={title + '没有完成'}>{error}</Alert>}
                <Button
                  type="submit"
                  className="oc-btn--block"
                  loading={submitAccount.isPending}
                  disabled={
                    submitAccount.isPending ||
                    (needsCaptcha && (!captcha.data || captcha.isFetching))
                  }
                >
                  {submitAccount.isPending ? '提交中…' : title}
                </Button>
              </form>
            )}

            {!registered && (
              <p className="oc-auth__alternate">
                {register ? '已经有账号？' : '还没有账号？'}
                <Link
                  className="oc-link"
                  to={{ pathname: register ? '/login' : '/register', search }}
                >
                  {register ? '去登录' : '立即注册'}
                </Link>
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export function LoginPage() {
  return <AccountForm register={false} />
}

export function RegisterPage() {
  return <AccountForm register />
}
