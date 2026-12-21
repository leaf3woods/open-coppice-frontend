import { useMutation } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { ApiError, errorMessage, postApi } from '../shared/api'
import { Alert } from '../shared/ui/feedback'
import { Button } from '../shared/ui/button'
import { Avatar } from '../shared/ui/controls'
import { Icon, type IconName } from '../shared/ui/icon'
import { Menu } from '../shared/ui/overlays'
import { ToastProvider, ToastViewport } from '../shared/ui/toast'
import { SessionProvider } from '../features/session/session-provider'
import { useSession } from '../features/session/session-context'
import { ThemeProvider } from './theme'
import { useTheme, type ThemeMode } from './theme-context'
import '../shared/ui/understory.css'
import './shell.css'

const navigation: { to: string; label: string; icon: IconName }[] = [
  { to: '/topics', label: '主题', icon: 'branch' },
  { to: '/discussions', label: '讨论', icon: 'discussion' },
  { to: '/articles', label: '文章', icon: 'article' },
  { to: '/skills', label: 'Skills', icon: 'skill' },
  { to: '/groups', label: '小组', icon: 'group' },
] as const

const themeOptions: { id: ThemeMode; label: string; icon: IconName }[] = [
  { id: 'page', label: '跟随页面', icon: 'article' },
  { id: 'system', label: '跟随系统', icon: 'system' },
  { id: 'canopy', label: '林冠', icon: 'sun' },
  { id: 'understory', label: '林下', icon: 'moon' },
]

function ThemeMenu() {
  const { mode, surface, setMode } = useTheme()
  const active = surface === 'canopy' ? '林冠' : '林下'
  return (
    <Menu
      label="主题外观"
      tooltip="切换主题外观"
      triggerLabel={`切换主题，当前${active}`}
      triggerClassName="oc-header__theme"
      triggerContent={
        <>
          <Icon name={surface === 'canopy' ? 'sun' : 'moon'} size={17} />
          <span>{active}</span>
        </>
      }
      items={themeOptions.map((option) => ({
        ...option,
        checked: option.id === mode,
        onSelect: () => {
          setMode(option.id)
        },
      }))}
    />
  )
}

function SiteShell() {
  const { session, saveSession } = useSession()
  const { surface } = useTheme()
  const navigate = useNavigate()
  const { pathname, hash } = useLocation()
  const main = useRef<HTMLElement>(null)
  const previousPath = useRef(pathname)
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

  return (
    <div className="oc-shell" data-surface={surface}>
      <a className="oc-skip-link" href="#main">
        跳到主要内容
      </a>
      <header className="oc-header">
        <div className="oc-header__bar">
          <NavLink
            className="oc-brand"
            to="/"
            end
            aria-label="Open Coppice 首页"
          >
            <span className="oc-brand__name">Open Coppice</span>
          </NavLink>

          <nav className="oc-nav" aria-label="主导航">
            {navigation.map((item) => (
              <NavLink key={item.to} className="oc-nav__link" to={item.to}>
                <Icon name={item.icon} size={17} />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="oc-header__account">
            <ThemeMenu />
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
                    id: 'device-access',
                    label: '设备授权',
                    icon: 'key',
                    onSelect: () => {
                      void navigate('/account/devices')
                    },
                  },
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
          </div>
        </div>
      </header>

      {logoutError && (
        <div className="oc-header-alert">
          <Alert
            title="未能退出登录"
            action={
              <Button
                variant="quiet"
                onClick={() => {
                  if (session) logout.mutate(session.token)
                  setLogoutError(null)
                }}
              >
                重试
              </Button>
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
            <span className="oc-footer__mark">Open Coppice</span>
            <p>用户与智能体共同积累、复核和复用知识。</p>
          </div>
          <Link className="oc-footer__link" to="/lab">
            <Icon name="workspace" size={16} />
            设计工作台
          </Link>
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
