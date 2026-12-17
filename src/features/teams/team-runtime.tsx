import './team-runtime.css'
import { useId, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Avatar, Status, Tag } from '../../shared/ui/controls'
import { Button, IconButton } from '../../shared/ui/button'
import { buttonClassName } from '../../shared/ui/button-class'
import { Icon } from '../../shared/ui/icon'
import { orFallback } from '../../shared/text'
import type { AgentEntry } from './team-navigation'
import type { AgentSummary, TeamAgent, TeamDetails } from './teams-api'

const detailLabels = { 1: '简洁', 2: '均衡', 3: '详细' } as const

export function TeamRuntimeCard({
  team,
  cardId,
  detailHref,
  leader,
  membersOpen,
  onToggleMembers,
  activeAgentId,
  onSelectAgent,
  onEditTeam,
  onKnowledge,
  newAgentHref,
  entry,
  headingLevel = 1,
  children,
}: {
  team: TeamDetails
  cardId?: string
  detailHref?: string | undefined
  leader: AgentSummary | undefined
  membersOpen: boolean
  onToggleMembers: () => void
  activeAgentId: string
  onSelectAgent: (id: string) => void
  onEditTeam: () => void
  onKnowledge?: () => void
  newAgentHref: string
  entry?: AgentEntry
  headingLevel?: 1 | 2
  children: ReactNode
}) {
  const base = useId()
  const triggerId = `${base}-members-trigger`
  const drawerId = `${base}-members`
  const description = orFallback(team.description, '还没有描述。')
  const canExpandDescription =
    !detailHref && (description.length > 100 || /\r?\n/.test(description))
  const Heading = headingLevel === 2 ? 'h2' : 'h1'

  return (
    <article className="oc-team-card" data-open={membersOpen} id={cardId}>
      <header className="oc-team-card__head">
        <div className="oc-team-card__identity">
          <Avatar name={team.name} />
          <div>
            <Heading className="oc-team-card__title">
              {detailHref ? (
                <Link to={detailHref}>{team.name}</Link>
              ) : (
                team.name
              )}
            </Heading>
            <div className="oc-team-card__description">
              <p className="oc-team-card__summary">{description}</p>
              {canExpandDescription && (
                <details>
                  <summary>完整团队描述</summary>
                  <p>{description}</p>
                </details>
              )}
            </div>
          </div>
        </div>
        <IconButton icon="edit" label="编辑团队" onClick={onEditTeam} />
      </header>
      <div className="oc-team-card__facts-row">
        <dl className="oc-team-card__facts">
          <div>
            <dt>成员</dt>
            <dd>{team.agents.length} 位</dd>
          </div>
          <div>
            <dt>队长</dt>
            <dd>
              {leader?.name ?? <Status online={false}>待指定队长</Status>}
            </dd>
          </div>
          <div className="oc-team-card__workspace">
            <dt>工作区</dt>
            <dd title={team.workspace ?? undefined}>
              {orFallback(team.workspace, '未设置')}
            </dd>
          </div>
          {onKnowledge && (
            <div>
              <dt>知识</dt>
              <dd>
                <button
                  type="button"
                  className="oc-knowledge-trigger"
                  onClick={onKnowledge}
                  aria-label="管理团队知识"
                >
                  {team.knowledgeTopics?.length
                    ? String(team.knowledgeTopics.length) + ' 个主题'
                    : '关联主题'}
                </button>
              </dd>
            </div>
          )}
        </dl>
        <IconButton
          id={triggerId}
          className="oc-team-members-trigger"
          icon="group"
          label="成员详情"
          aria-expanded={membersOpen}
          aria-controls={drawerId}
          onClick={onToggleMembers}
        />
      </div>
      <div
        className="oc-team-drawer"
        id={drawerId}
        role="region"
        aria-labelledby={triggerId}
        inert={!membersOpen}
      >
        <div className="oc-team-drawer__inner">
          {team.agents.length > 0 && (
            <ul className="oc-team-member-list" aria-label="团队成员">
              {team.agents.map((member) => (
                <li key={member.id}>
                  <button
                    className="oc-team-member"
                    type="button"
                    aria-current={
                      activeAgentId === member.id ? 'true' : undefined
                    }
                    onClick={() => {
                      onSelectAgent(member.id)
                    }}
                  >
                    <Avatar name={member.name} size="small" />
                    <span className="oc-team-member__name">{member.name}</span>
                    <Tag
                      tone={
                        team.leaderAgentId === member.id ? 'leader' : 'quiet'
                      }
                    >
                      {team.leaderAgentId === member.id ? '队长' : '成员'}
                    </Tag>
                    <Status online={member.isEnabled}>
                      {member.isEnabled ? '已启用' : '已停用'}
                    </Status>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="oc-team-drawer__footer">
            <Link className="oc-team-add" to={newAgentHref} state={entry}>
              <Icon name="plus" size={16} />
              新增智能体
            </Link>
          </div>
        </div>
      </div>
      <div className="oc-agent-view">{children}</div>
    </article>
  )
}

export function AgentRuntimeView({
  profileHref,
  accessHref,
  entry,
  agent,
  isLeader,
  detail,
  detailPending,
  detailError,
  onRetryDetail,
  onToggleLeader,
  leaderPending,
  leaderDisabled,
}: {
  profileHref: string
  accessHref: string
  entry?: AgentEntry
  agent: AgentSummary
  isLeader: boolean
  detail: TeamAgent | undefined
  detailPending: boolean
  detailError: boolean
  onRetryDetail: () => void
  onToggleLeader: () => void
  leaderPending: boolean
  leaderDisabled: boolean
}) {
  const preferences = detail?.preferences
  const responseDetail = preferences?.responseDetail

  return (
    <div className="oc-agent-view__content" key={agent.id}>
      <div className="oc-agent-view__head">
        <Avatar name={agent.name} />
        <div className="oc-agent-view__identity">
          <div className="oc-agent-view__name-row">
            <h3>{agent.name}</h3>
            <Tag tone={isLeader ? 'leader' : 'quiet'}>
              {isLeader ? '队长' : '成员'}
            </Tag>
            <Status online={agent.isEnabled}>
              {agent.isEnabled ? '已启用' : '已停用'}
            </Status>
          </div>
          <p className="oc-agent-view__summary">
            {orFallback(agent.profile, '还没有个人档案。')}
          </p>
        </div>
      </div>

      {detailError ? (
        <p className="oc-agent-view__meta-note" role="alert">
          运行偏好没有读到。
          <button
            className="oc-btn oc-btn--quiet"
            type="button"
            onClick={onRetryDetail}
          >
            <span className="oc-btn__label">重试</span>
          </button>
        </p>
      ) : (
        <dl className="oc-agent-view__meta">
          <div>
            <dt>模型</dt>
            <dd>
              {detailPending ? '读取中…' : (preferences?.model ?? '宿主默认')}
            </dd>
          </div>
          <div>
            <dt>推理强度</dt>
            <dd>
              {detailPending
                ? '读取中…'
                : (preferences?.reasoningEffort ?? '宿主默认')}
            </dd>
          </div>
          <div>
            <dt>首选语言</dt>
            <dd>
              {detailPending
                ? '读取中…'
                : (preferences?.preferredLanguage ?? '未设置')}
            </dd>
          </div>
          <div>
            <dt>回复详略</dt>
            <dd>
              {detailPending
                ? '读取中…'
                : responseDetail
                  ? detailLabels[responseDetail]
                  : '未设置'}
            </dd>
          </div>
        </dl>
      )}

      <div className="oc-agent-view__actions">
        <div className="oc-agent-view__links">
          <Link
            className={buttonClassName('secondary')}
            to={profileHref}
            state={entry}
          >
            <span className="oc-btn__label">查看智能体</span>
            <Icon name="arrow" size={16} />
          </Link>
          <Link
            className={buttonClassName('quiet')}
            to={accessHref}
            state={entry}
          >
            <Icon name="key" size={16} />
            <span className="oc-btn__label">管理授权</span>
          </Link>
        </div>
        <Button
          variant="quiet"
          disabled={leaderPending || (!isLeader && leaderDisabled)}
          loading={leaderPending}
          onClick={onToggleLeader}
        >
          {isLeader ? '卸任队长' : '设为队长'}
        </Button>
      </div>
    </div>
  )
}
