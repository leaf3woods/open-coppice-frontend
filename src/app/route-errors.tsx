import { Link, isRouteErrorResponse, useRouteError } from 'react-router'
import { buttonClassName } from '../shared/ui/button-class'
import { useDocumentTitle } from '../shared/use-document-title'

export function NotFoundPage() {
  useDocumentTitle('没有找到页面')
  return (
    <section className="oc-not-found">
      <div className="oc-not-found__inner">
        <p className="oc-not-found__code">404</p>
        <h1>这条林间小径没有通向页面。</h1>
        <p>地址可能已经改变。回到首页，或从知识索引继续。</p>
        <div className="oc-not-found__actions">
          <Link className={buttonClassName()} to="/">
            回到首页
          </Link>
          <Link className={buttonClassName('secondary')} to="/articles">
            浏览文章
          </Link>
        </div>
      </div>
    </section>
  )
}

export function RouteErrorPage() {
  useDocumentTitle('页面出错')
  const error = useRouteError()
  const status = isRouteErrorResponse(error) ? error.status : null
  return (
    <main className="oc-error-page">
      <p className="oc-error-page__code">{status ?? '!'}</p>
      <h1>页面没有正常展开。</h1>
      <p>可以刷新后重试。如果问题持续存在，请稍后再来。</p>
      <Link className={buttonClassName()} to="/">
        回到首页
      </Link>
    </main>
  )
}
