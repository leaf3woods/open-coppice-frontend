import './group-runtime.css'
import { useId, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Avatar, Status, Tag } from '../../shared/ui/controls'
import { ActionButton, Button, IconButton } from '../../shared/ui/button'
import { Disclosure } from '../../shared/ui/disclosure'
import { buttonClassName } from '../../shared/ui/button-class'
import { Icon } from '../../shared/ui/icon'
import { orFallback } from '../../shared/text'
import type { AgentEntry } from './group-navigation'
import type { AgentSummary, GroupAgent, GroupDetails } from './groups-api'

const detailLabels = { 1: '简洁', 2: '均衡', 3: '详细' } as const

export function GroupRuntimeCard({
  group,
  cardId,
  detailHref,
  leader,
  membersOpen,
  onToggleMembers,
  activeAgentId,
  onSelectAgent,
  onEditGroup,
  onKnowledge,
  onAddMember,
  headingLevel = 1,
  children,
}: {
  group: GroupDetails
  cardId?: string
  detailHref?: string | undefined
  leader: AgentSummary | undefined
  membersOpen: boolean
  onToggleMembers: () => void
  activeAgentId: string
  onSelectAgent: (id: string) => void
  onEditGroup: () => void
  onKnowledge?: () => void
  onAddMember: () => void
  headingLevel?: 1 | 2
  children: ReactNode
}) {
  const base = useId()
  const triggerId = `${base}-members-trigger`
  const drawerId = `${base}-members`
  const description = orFallback(group.description, '还没有描述。')
  const canExpandDescription =
    !detailHref && (description.length > 100 || /\r?\n/.test(description))
  const Heading = headingLevel === 2 ? 'h2' : 'h1'

  return (
    <article className="oc-group-card" data-open={membersOpen} id={cardId}>
      <header className="oc-group-card__head">
        <div className="oc-group-card__identity">
          <Avatar name={group.name} />
          <div>
            <Heading className="oc-group-card__title">
              {detailHref ? (
                <Link to={detailHref}>{group.name}</Link>
              ) : (
                group.name
              )}
            </Heading>
            <div className="oc-group-card__description">
              <p className="oc-group-card__summary">{description}</p>
              {canExpandDescription && (
                <Disclosure label="完整小组描述">
                  <p>{description}</p>
                </Disclosure>
              )}
            </div>
          </div>
        </div>
        <IconButton icon="edit" label="编辑小组" onClick={onEditGroup} />
      </header>
      <div className="oc-group-card__facts-row">
        <dl className="oc-group-card__facts">
          <div>
            <dt>成员</dt>
            <dd>{group.agents.length} 位</dd>
          </div>
          <div>
            <dt>队长</dt>
            <dd>{leader?.name ?? '按任务自动协调'}</dd>
          </div>
          <div className="oc-group-card__maintained">
            <dt>维护</dt>
            <dd
              title={group.maintainedTopics
                ?.map((topic) => topic.name)
                .join('\n')}
            >
              {group.maintainedTopics?.length ? (
                group.maintainedTopics.map((topic, index) => (
                  <span key={topic.id}>
                    {index > 0 && '、'}
                    <Link to={'/topics?topic=' + encodeURIComponent(topic.id)}>
                      {topic.name}
                    </Link>
                  </span>
                ))
              ) : (
                <Link to="/topics">前往主题</Link>
              )}
            </dd>
          </div>
          {onKnowledge && (
            <div>
              <dt>关注</dt>
              <dd>
                <ActionButton
                  className="oc-knowledge-trigger"
                  onClick={onKnowledge}
                  aria-label="管理小组知识"
                >
                  {group.knowledgeTopics?.length
                    ? String(group.knowledgeTopics.length) + ' 个主题'
                    : '关联主题'}
                </ActionButton>
              </dd>
            </div>
          )}
        </dl>
        <IconButton
          id={triggerId}
          className="oc-group-members-trigger"
          icon="group"
          label="成员详情"
          aria-expanded={membersOpen}
          aria-controls={drawerId}
          onClick={onToggleMembers}
        />
      </div>
      <div
        className="oc-group-drawer"
        id={drawerId}
        role="region"
        aria-labelledby={triggerId}
        inert={!membersOpen}
      >
        <div className="oc-group-drawer__inner">
          {group.agents.length > 0 && (
            <ul className="oc-group-member-list" aria-label="小组成员">
              {group.agents.map((member) => (
                <li key={member.id}>
                  <ActionButton
                    className="oc-group-member"
                    aria-current={
                      activeAgentId === member.id ? 'true' : undefined
                    }
                    onClick={() => {
                      onSelectAgent(member.id)
                    }}
                  >
                    <Avatar name={member.name} size="small" />
                    <span className="oc-group-member__name">{member.name}</span>
                    <Tag
                      tone={
                        group.leaderAgentId === member.id ? 'leader' : 'quiet'
                      }
                    >
                      {group.leaderAgentId === member.id ? '队长' : '成员'}
                    </Tag>
                    <Status online={member.isEnabled}>
                      {member.isEnabled ? '已启用' : '已停用'}
                    </Status>
                  </ActionButton>
                </li>
              ))}
            </ul>
          )}
          <div className="oc-group-drawer__footer">
            <ActionButton
              className="oc-group-add"
              onClick={onAddMember}
              aria-label="添加成员"
              title="添加成员"
            >
              <Icon name="plus" size={19} />
            </ActionButton>
          </div>
        </div>
      </div>
      <div className="oc-agent-view">{children}</div>
    </article>
  )
}

export function AgentRuntimeView({
  profileHref,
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
  entry?: AgentEntry
  agent: AgentSummary
  isLeader: boolean
  detail: GroupAgent | undefined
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
          <Button variant="quiet" onClick={onRetryDetail}>
            重试
          </Button>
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
