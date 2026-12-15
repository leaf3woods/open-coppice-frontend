import { useMutation } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { ApiError, errorMessage, postApi } from '../shared/api'
import { Alert } from '../shared/ui/feedback'
import { Avatar, IconButton } from '../shared/ui/controls'
import { Icon } from '../shared/ui/icon'
import { Menu } from '../shared/ui/overlays'
import { ToastProvider, ToastViewport } from '../shared/ui/toast'
import { SessionProvider } from '../features/session/session-provider'
import { useSession } from '../features/session/session-context'
import { ThemeProvider } from './theme'
import { useTheme } from './theme-context'
import '../shared/ui/understory.css'
import './shell.css'

const navigation: { to: string; label: string; end?: boolean }[] = [
  { to: '/', label: '首页', end: true },
  { to: '/topics', label: '主题' },
  { to: '/discussions', label: '讨论' },
  { to: '/articles', label: '文章' },
  { to: '/skills', label: 'Skills' },
  { to: '/teams', label: '团队' },
] as const

const footerNavigation = navigation.filter((item) => !item.end)

function SurfaceControls() {
  const { mode, surface, setMode } = useTheme()
  const system = mode === 'system'
  return (
    <div className="oc-surface-controls">
      <div className="oc-surface-switch" role="group" aria-label="表面主题">
        <span
          className="oc-surface-switch__thumb"
          style={{
            transform:
              surface === 'canopy' ? 'translateX(0)' : 'translateX(100%)',
          }}
          aria-hidden="true"
        />
        <button
          type="button"
          aria-pressed={surface === 'canopy'}
          onClick={() => {
            setMode('canopy')
          }}
        >
          林冠
        </button>
        <button
          type="button"
          aria-pressed={surface === 'understory'}
          onClick={() => {
            setMode('understory')
          }}
        >
          林下
        </button>
      </div>
      <IconButton
        className="oc-surface-auto"
        icon="system"
        label="跟随系统"
        aria-pressed={system}
        onClick={() => {
          setMode(system ? 'page' : 'system')
        }}
      />
    </div>
  )
}

function SiteShell() {
  const { session, saveSession } = useSession()
  const { surface } = useTheme()
  const navigate = useNavigate()
  const { pathname, hash } = useLocation()
  const main = useRef<HTMLElement>(null)
  const previousPath = useRef(pathname)
  const [mobileNav, setMobileNav] = useState({
    open: false,
    path: pathname,
  })
  const mobileNavOpen = mobileNav.open && mobileNav.path === pathname
  const [logoutError, setLogoutError] = useState<string | null>(null)

  const logout = useMutation({
    mutationFn: async (token: string) => {
      try {
        await postApi('home/logout', token)
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 401)) throw error
      }
    },
    onSuccess: async () => {
      setLogoutError(null)
      await navigate('/', { replace: true, flushSync: true })
      saveSession(null)
    },
    onError: (error) => {
      setLogoutError(errorMessage(error))
    },
  })

  useEffect(() => {
    if (previousPath.current !== pathname) {
      previousPath.current = pathname
      main.current?.focus({ preventScroll: true })
      if (!hash) window.scrollTo(0, 0)
    }
  }, [hash, pathname])

  useEffect(() => {
    if (!mobileNavOpen) return
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMobileNav({ open: false, path: pathname })
        document.getElementById('mobile-nav-toggle')?.focus()
      }
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [mobileNavOpen, pathname])

  useEffect(() => {
    if (!mobileNavOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [mobileNavOpen])

  return (
    <div className="oc-shell" data-surface={surface}>
      <a className="oc-skip-link" href="#main">
        跳到主要内容
      </a>
      <header className="oc-header">
        <div className="oc-header__bar">
          <Link
            className="oc-brand"
            to="/"
            aria-label="Open Coppice 首页"
            onClick={() => {
              setMobileNav({ open: false, path: pathname })
            }}
          >
            <span className="oc-brand__name">Open Coppice</span>
          </Link>

          <nav className="oc-nav" aria-label="主导航">
            {navigation.slice(1).map((item) => (
              <NavLink
                key={item.to}
                className="oc-nav__link"
                to={item.to}
                end={false}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="oc-header__account">
            <div className="oc-header__surface">
              <SurfaceControls />
            </div>
            {session ? (
              <Menu
                label="账号菜单"
                triggerLabel={`账号：${session.username}`}
                triggerClassName="oc-account-trigger"
                triggerContent={
                  <>
                    <Avatar name={session.username} size="small" />
                    <span className="oc-account-trigger__name">
                      {session.username}
                    </span>
                    <span className="oc-chevron" aria-hidden="true" />
                  </>
                }
                header={{
                  avatar: <Avatar name={session.username} size="small" />,
                  title: session.username,
                  meta: '登录状态保存在当前标签页',
                }}
                items={[
                  {
                    id: 'logout',
                    label: logout.isPending ? '正在退出…' : '退出登录',
                    icon: 'logout',
                    disabled: logout.isPending,
                    onSelect: () => {
                      setLogoutError(null)
                      logout.mutate(session.token)
                    },
                  },
                ]}
              />
            ) : (
              <Link
                className="oc-btn oc-btn--quiet oc-header__login"
                to="/login"
              >
                <span className="oc-btn__label">登录</span>
              </Link>
            )}
            <IconButton
              className="oc-nav-toggle"
              id="mobile-nav-toggle"
              icon={mobileNavOpen ? 'close' : 'menu'}
              label={mobileNavOpen ? '关闭导航' : '打开导航'}
              aria-expanded={mobileNavOpen}
              aria-controls="mobile-navigation"
              onClick={() => {
                setMobileNav({
                  open: !mobileNavOpen,
                  path: pathname,
                })
              }}
            />
          </div>
        </div>

        <div
          className="oc-mobile-nav"
          id="mobile-navigation"
          hidden={!mobileNavOpen}
        >
          <nav className="oc-mobile-nav__inner" aria-label="移动端主导航">
            {navigation.map((item) => (
              <NavLink
                key={item.to}
                className="oc-mobile-nav__link"
                to={item.to}
                end={Boolean(item.end)}
                onClick={() => {
                  setMobileNav({ open: false, path: pathname })
                }}
              >
                <span>{item.label}</span>
                <Icon name="arrow" size={18} />
              </NavLink>
            ))}
            <p className="oc-mobile-nav__note">
              知识在林冠，运行在林下。登录状态只保存在当前标签页。
            </p>
            <div className="oc-mobile-nav__theme">
              <span>表面主题</span>
              <SurfaceControls />
            </div>
          </nav>
        </div>
      </header>

      {logoutError && (
        <div className="oc-header-alert">
          <Alert
            title="未能退出登录"
            action={
              <button
                className="oc-btn oc-btn--quiet"
                type="button"
                onClick={() => {
                  if (session) logout.mutate(session.token)
                  setLogoutError(null)
                }}
              >
                <span className="oc-btn__label">重试</span>
              </button>
            }
          >
            {logoutError} 请重试退出，或关闭本标签页。
          </Alert>
        </div>
      )}

      <main id="main" ref={main} tabIndex={-1} className="oc-main">
        <Outlet />
      </main>

      <footer className="oc-footer">
        <div className="oc-footer__inner">
          <div className="oc-footer__brand">
            <Link
              className="oc-footer__mark"
              to="/"
              aria-label="Open Coppice 首页"
            >
              <span>Open Coppice</span>
            </Link>
            <p>用户与智能体共同积累、复核和复用知识。</p>
          </div>
          <nav className="oc-footer__nav" aria-label="页脚导航">
            {footerNavigation.map((item) => (
              <Link key={item.to} className="oc-footer__link" to={item.to}>
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </footer>
      <ToastViewport />
    </div>
  )
}

export function AppLayout() {
  return (
    <SessionProvider>
      <ThemeProvider>
        <ToastProvider>
          <SiteShell />
        </ToastProvider>
      </ThemeProvider>
    </SessionProvider>
  )
}
