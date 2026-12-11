import { Link } from 'react-router'

export function RouteLoading() {
  return (
    <main className="page-shell">
      <p className="feedback" role="status">
        正在打开页面…
      </p>
    </main>
  )
}

export function NotFoundPage() {
  return (
    <section className="account-page">
      <h1>页面不存在</h1>
      <p>请检查地址，或返回首页继续浏览。</p>
      <Link to="/" className="button">
        返回首页
      </Link>
    </section>
  )
}

export function RouteErrorPage() {
  return (
    <main className="page-shell account-page">
      <h1>页面暂时无法打开</h1>
      <p>请刷新页面重试。</p>
      <a className="button" href="/">
        重新打开首页
      </a>
    </main>
  )
}
