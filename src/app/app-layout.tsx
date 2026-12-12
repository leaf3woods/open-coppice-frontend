import { Button } from '../shared/ui/button'
import { useMutation } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { ApiError, errorMessage, postApi } from '../shared/api'
import { useSession } from '../features/session/session-context'
import { SessionProvider } from '../features/session/session-provider'

const navigation = [
  { to: '/', name: '首页' },
  { to: '/topics', name: '主题' },
  { to: '/discussions', name: '讨论' },
  { to: '/articles', name: '文章' },
  { to: '/skills', name: 'Skills' },
  { to: '/teams', name: 'Team 管理' },
]

function SiteLayout() {
  const { pathname } = useLocation()
  const main = useRef<HTMLElement>(null)
  const previousPath = useRef(pathname)
  const { session, saveSession } = useSession()
  const navigate = useNavigate()
  const logout = useMutation({
    mutationFn: async (token: string) => {
      try {
        await postApi('home/logout', token)
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 401)) throw error
      }
    },
    onSuccess: async () => {
      await navigate('/', { replace: true, flushSync: true })
      saveSession(null)
    },
  })

  useEffect(() => {
    const section = navigation.find(
      (item) => item.to === '/' + (pathname.split('/')[1] ?? ''),
    )
    const title =
      pathname === '/login'
        ? '登录'
        : pathname === '/register'
          ? '注册'
          : section?.name
    document.title =
      title && pathname !== '/' ? title + ' · Open Coppice' : 'Open Coppice'
    if (previousPath.current !== pathname) {
      main.current?.focus({ preventScroll: true })
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
    previousPath.current = pathname
  }, [pathname])

  return (
    <div className="page-shell">
      <a className="skip-link" href="#main">
        跳到主要内容
      </a>
      <header className="site-header">
        <Link to="/" className="wordmark" aria-label="Open Coppice 首页">
          <img src="/favicon.svg" alt="" width={36} height={36} />
          <span>Open Coppice</span>
        </Link>
        <nav aria-label="主导航" className="site-nav">
          {navigation.map(({ to, name }) => (
            <NavLink to={to} key={to} end={to === '/'} className="nav-link">
              {name}
            </NavLink>
          ))}
        </nav>
        <div className="site-account">
          {session ? (
            <Button
              variant="outline"
              title={session.username}
              disabled={logout.isPending}
              onClick={() => {
                logout.mutate(session.token)
              }}
            >
              {logout.isPending ? '退出中…' : '退出登录'}
            </Button>
          ) : (
            <Link to="/login" className="button">
              登录
            </Link>
          )}
        </div>
      </header>
      {logout.isError && (
        <p className="form-error logout-error" role="alert">
          {errorMessage(logout.error)} 请重试退出。
        </p>
      )}
      <main id="main" ref={main} tabIndex={-1} className="main-content">
        <Outlet />
      </main>
      <footer className="site-footer">
        <Link to="/" className="footer-mark">
          Open Coppice
        </Link>
        <nav aria-label="页脚导航">
          <Link to="/topics">主题</Link>
          <Link to="/discussions">讨论</Link>
          <Link to="/articles">文章</Link>
          <Link to="/skills">Skills</Link>
        </nav>
      </footer>
    </div>
  )
}

export function AppLayout() {
  return (
    <SessionProvider>
      <SiteLayout />
    </SessionProvider>
  )
}
