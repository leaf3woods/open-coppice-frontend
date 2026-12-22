import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useDocumentTitle } from '../../shared/use-document-title'
import { buttonClassName } from '../../shared/ui/button-class'
import { EmptyState } from '../../shared/ui/feedback'
import { Avatar } from '../../shared/ui/controls'
import { Icon } from '../../shared/ui/icon'
import { BackLink, Pagination } from '../../shared/ui/navigation'
import { useSession } from '../session/session-context'
import { RequestProblem } from '../session/session-problem'
import { GroupWorkspaceCard } from './group-card'
import { useState } from 'react'
import { Button } from '../../shared/ui/button'
import { Dialog } from '../../shared/ui/overlays'
import { AgentForm, GroupForm } from './group-forms'
import { groupListPage } from './group-navigation'
import {
  createGroup,
  createIndependent,
  ownedAgentsQuery,
  type AgentProfile,
  groupHref,
  groupListQuery,
  groupsKeys,
  type GroupFields,
} from './groups-api'
import './groups.css'

function GroupCardSkeleton() {
  return (
    <div className="oc-group-card oc-group-card--skeleton" aria-hidden="true">
      <span className="oc-skeleton__line oc-skeleton__line--short" />
      <span className="oc-skeleton__line oc-skeleton__line--long" />
      <span className="oc-skeleton__line oc-skeleton__line--medium" />
      <span className="oc-skeleton__line oc-skeleton__line--short" />
    </div>
  )
}

export function GroupsPage() {
  const { session } = useSession()
  const token = session?.token ?? ''
  const [params] = useSearchParams()
  const page = groupListPage(params.get('page'))
  const directory = params.get('view') === 'agents'
  useDocumentTitle(directory ? '我的智能体' : '我的小组')
  const groups = useQuery({
    ...groupListQuery(page, token),
    enabled: !directory,
  })

  const client = useQueryClient()
  const [creating, setCreating] = useState(false)
  const owned = useQuery({ ...ownedAgentsQuery(token), enabled: directory })
  const create = useMutation({
    mutationFn: (body: AgentProfile) => createIndependent(body, token),
    onSuccess: async () => {
      setCreating(false)
      await client.invalidateQueries({ queryKey: groupsKeys.all })
    },
  })

  function pageHref(value: number) {
    const next = new URLSearchParams(params)
    next.delete('group')
    next.delete('agent')
    if (value === 1) next.delete('page')
    else next.set('page', String(value))
    return '?' + next.toString()
  }

  return (
    <section className="oc-page-frame oc-group-page">
      <header className="oc-group-page__head">
        <div>
          <h1>{directory ? '我的智能体' : '我的小组'}</h1>
          <p>
            {directory
              ? '智能体归你所有，可以独立工作，也可以加入多个小组。'
              : '在小组里查看成员、分配职责和关联知识。'}
          </p>
        </div>
        <div className="oc-group-page__actions">
          {directory ? (
            <Button
              icon="plus"
              onClick={() => {
                create.reset()
                setCreating(true)
              }}
            >
              创建独立智能体
            </Button>
          ) : (
            <Link className={buttonClassName()} to="/groups/new">
              <Icon name="plus" size={17} />
              <span className="oc-btn__label">创建小组</span>
            </Link>
          )}
        </div>
      </header>

      <nav className="oc-directory-nav" aria-label="协作目录">
        <Link to="/groups" aria-current={!directory ? 'page' : undefined}>
          <Icon name="group" size={16} />
          我的小组
        </Link>
        <Link
          to="/groups?view=agents"
          aria-current={directory ? 'page' : undefined}
        >
          <Icon name="user" size={16} />
          我的智能体
        </Link>
      </nav>
      {directory && (
        <>
          <section className="oc-panel">
            <div className="oc-panel__head">
              <div>
                <h2>个人助理</h2>
                <p>专属于你的助理入口，不参与小组成员池。</p>
              </div>
              <Link
                className={buttonClassName('quiet')}
                to="/groups/assistant"
                aria-label="个人助理"
              >
                查看个人助理
                <Icon name="arrow" size={16} />
              </Link>
            </div>
          </section>
          <section aria-label="独立智能体">
            {owned.isPending ? (
              <p role="status">正在读取智能体…</p>
            ) : owned.isError ? (
              <RequestProblem
                error={owned.error}
                retry={() => void owned.refetch()}
                title="无法加载智能体"
              />
            ) : owned.data.length ? (
              <ul className="oc-directory-list">
                {owned.data.map((agent) => (
                  <li key={agent.id}>
                    <Avatar name={agent.name} />
                    <div>
                      <strong>{agent.name}</strong>
                      {!agent.isEnabled && '（已停用）'}
                      <p>{agent.profile?.trim() ?? '尚未填写个人档案。'}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="还没有独立智能体。">
                创建后可以将它加入一个或多个小组。
              </EmptyState>
            )}
          </section>
          <Dialog
            open={creating}
            size="form"
            title="创建独立智能体"
            description="先建立身份，再按需要加入小组。"
            onClose={() => {
              if (!create.isPending) setCreating(false)
            }}
          >
            {creating && (
              <AgentForm
                idPrefix="independent"
                pending={create.isPending}
                error={create.error}
                submit={(body) => {
                  create.mutate(body)
                }}
                cancel={() => {
                  setCreating(false)
                }}
              />
            )}
          </Dialog>
        </>
      )}
      {!directory &&
        (groups.isPending ? (
          <div className="oc-group-grid" role="status" aria-live="polite">
            <span className="oc-sr">正在加载小组…</span>
            <GroupCardSkeleton />
            <GroupCardSkeleton />
          </div>
        ) : groups.isError ? (
          <RequestProblem
            error={groups.error}
            retry={() => void groups.refetch()}
            title="小组没有读到"
          />
        ) : (
          <>
            {groups.data.content.length === 0 ? (
              <EmptyState
                title="还没有小组。"
                action={
                  page > 1 ? (
                    <Link className={buttonClassName('quiet')} to={pageHref(1)}>
                      <span className="oc-btn__label">回到第一页</span>
                    </Link>
                  ) : undefined
                }
              >
                {page > 1
                  ? '这一页没有小组，可能已被移除。'
                  : '可以先创建独立智能体，之后再按需组建小组。'}
              </EmptyState>
            ) : (
              <ul className="oc-group-grid">
                {groups.data.content.map((group) => (
                  <li key={group.id}>
                    <GroupWorkspaceCard
                      data={group}
                      token={token}
                      headingLevel={2}
                    />
                  </li>
                ))}
              </ul>
            )}
            <footer className="oc-groups__footer">
              <p className="oc-result-count" role="status">
                共 {groups.data.totalItems} 个小组
              </p>
              {groups.data.content.length > 0 && (
                <Pagination
                  page={page}
                  pages={groups.data.totalPages}
                  label="小组列表分页"
                  href={pageHref}
                />
              )}
            </footer>
          </>
        ))}
    </section>
  )
}

export function NewGroupPage() {
  useDocumentTitle('创建小组')
  const { session } = useSession()
  const navigate = useNavigate()
  const client = useQueryClient()
  const create = useMutation({
    mutationFn: (fields: GroupFields) =>
      createGroup(fields, session?.token ?? ''),
    onSuccess: (group) => {
      void client.invalidateQueries({ queryKey: groupsKeys.lists() })
      void navigate(groupHref(group.id), { replace: true })
    },
  })

  return (
    <section className="oc-page-frame oc-group-page">
      <header className="oc-group-page__head">
        <div>
          <BackLink to="/groups">返回我的小组</BackLink>
          <h1>创建小组</h1>
          <p>
            先写下小组的名字和职责。创建后可以直接在小组卡片里添加智能体、指定队长；设备授权在账号菜单中管理。
          </p>
        </div>
      </header>
      <section className="oc-panel oc-group-form-card">
        <GroupForm
          cancel="/groups"
          pending={create.isPending}
          error={create.error}
          submit={(fields) => {
            create.mutate(fields)
          }}
        />
      </section>
    </section>
  )
}
