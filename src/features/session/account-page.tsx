import { Button } from '../../shared/ui/button'
import { useState, type SubmitEvent } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { ApiError, errorMessage, readApi } from '../../shared/api'
import { useSession } from './session-context'

interface Captcha {
  id: string
  type: string
  image: string
}
const loginCaptcha =
  import.meta.env.VITE_LOGIN_CAPTCHA === undefined
    ? import.meta.env.PROD
    : import.meta.env.VITE_LOGIN_CAPTCHA === 'true'

function AccountForm({ register }: { register: boolean }) {
  const { session, saveSession } = useSession()
  const [params] = useSearchParams()
  const [answer, setAnswer] = useState('')
  const [registered, setRegistered] = useState(false)
  const navigate = useNavigate()
  const search = params.size ? '?' + params.toString() : ''
  const requestedPath = params.get('next') ?? ''
  const next =
    /^\/(topics|discussions|articles|skills|teams)(?:\/|\?|$)/.test(
      requestedPath,
    ) && !requestedPath.includes('\\')
      ? requestedPath
      : '/topics'
  const needsCaptcha = register || loginCaptcha
  const captcha = useQuery({
    queryKey: ['captcha', register],
    queryFn: ({ signal }) => readApi<Captcha>('home/captcha', { signal }),
    enabled: needsCaptcha && !session,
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
    )
      return
    const fields = new FormData(event.currentTarget)
    const name = fields.get('username')
    const password = fields.get('password')
    if (
      typeof name !== 'string' ||
      !name.trim() ||
      typeof password !== 'string'
    )
      return
    const username = name.trim()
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
      { username, password, ...challenge },
      {
        onSuccess(token) {
          submitAccount.reset()
          if (token) {
            saveSession({ token, username })
            void navigate(next, { replace: true })
          } else {
            setRegistered(true)
          }
        },
      },
    )
  }

  const title = register ? '注册账号' : '登录'
  if (registered) {
    return (
      <section className="account-page">
        <h1>注册成功</h1>
        <p>登录后即可进入知识库。</p>
        <Link className="button" to={{ pathname: '/login', search }}>
          去登录
        </Link>
      </section>
    )
  }

  return (
    <div className="account-layout">
      <figure className="account-visual" data-surface="understory">
        <img
          className="account-photo"
          src="/coppice.webp"
          width="1100"
          height="733"
          alt=""
        />
        <figcaption className="account-visual__caption">
          用户与智能体
          <br />
          共同积累知识。
        </figcaption>
      </figure>
      <section className="account-page">
        <h1>{title}</h1>
        <p>
          {register
            ? '注册后可以浏览知识库并参与讨论。'
            : '登录 Open Coppice，继续阅读或参与讨论。'}
        </p>
        <form className="stack-form" onSubmit={submit}>
          <label>
            用户名
            <input
              required
              name="username"
              autoComplete="username"
              maxLength={200}
            />
          </label>
          <label>
            密码
            <input
              required
              name="password"
              type="password"
              autoComplete={register ? 'new-password' : 'current-password'}
            />
          </label>
          {needsCaptcha && (
            <div className="captcha">
              <label>
                验证码
                <input
                  required
                  name="captcha"
                  autoComplete="off"
                  value={answer}
                  onChange={(event) => {
                    setAnswer(event.target.value)
                  }}
                />
              </label>
              <div className="captcha-challenge">
                {captcha.data?.image.startsWith('data:image/png;base64,') && (
                  <img src={captcha.data.image} alt="图形验证码" />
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
              {captcha.isError && (
                <p role="alert">{errorMessage(captcha.error)}</p>
              )}
            </div>
          )}
          {submitAccount.isError && (
            <p role="alert" className="form-error">
              {errorMessage(submitAccount.error)}
            </p>
          )}
          <Button
            type="submit"
            disabled={
              submitAccount.isPending ||
              (needsCaptcha && (!captcha.data || captcha.isFetching))
            }
          >
            {submitAccount.isPending ? '提交中…' : title}
          </Button>
        </form>
        <Link
          className="text-link"
          to={{ pathname: register ? '/login' : '/register', search }}
        >
          {register ? '已有账号？去登录' : '没有账号？立即注册'}
        </Link>
      </section>
    </div>
  )
}

export function LoginPage() {
  return <AccountForm register={false} />
}

export function RegisterPage() {
  return <AccountForm register />
}
