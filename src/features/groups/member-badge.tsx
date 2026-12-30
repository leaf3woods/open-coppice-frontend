import { useState, type ReactNode } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Dialog } from '../../shared/ui/overlays'
import { RequestProblem } from '../session/session-problem'
import { Button, IconButton } from '../../shared/ui/button'
import { Avatar, Tag } from '../../shared/ui/controls'
import { useToast } from '../../shared/ui/toast-context'
import { Link } from 'react-router'
import type {
  ContributionKind,
  MemberDirectoryEntry,
} from './member-directory-api'
import './members.css'

interface MemberBadgeProps {
  id: string
  name: string
  profile?: string | null
  state: 'active' | 'disabled' | 'candidate'
  footer?: ReactNode
  career?: MemberDirectoryEntry
  onContribution?: (kind: ContributionKind) => void
  onRetire?: () => void | Promise<void>
  onAssistantChange?: () => void
  assistantPending?: boolean
  face?: { flipped: boolean; toggle: () => void }
}

const dateFormatter = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium' })

function formatDate(value: string | null) {
  return value && !Number.isNaN(Date.parse(value))
    ? dateFormatter.format(new Date(value))
    : '暂无记录'
}

function tenure(value: string) {
  const days = Math.max(
    0,
    Math.floor((Date.now() - Date.parse(value)) / 86400000),
  )
  if (!Number.isFinite(days)) return '未知'
  if (days === 0) return '入驻当天'
  if (days < 365) return String(days) + ' 天'
  return String(Math.floor(days / 365)) + ' 年 ' + String(days % 365) + ' 天'
}

export function MemberBadge({
  id,
  name,
  profile,
  state,
  footer,
  career,
  onContribution,
  onRetire,
  onAssistantChange,
  assistantPending,
  face,
}: MemberBadgeProps) {
  const [localFlip, setLocalFlip] = useState(false)
  const flipped = face?.flipped ?? localFlip
  function flip() {
    if (face) face.toggle()
    else setLocalFlip((value) => !value)
  }
  const [retiring, setRetiring] = useState(false)
  const [readingProfile, setReadingProfile] = useState(false)
  const retire = useMutation({
    mutationFn: async () => {
      await onRetire?.()
    },
    retry: false,
    onSuccess: () => {
      setRetiring(false)
    },
  })
  const { notify } = useToast()
  const candidate = state === 'candidate'
  const isAssistant = state === 'active' && career?.isAssistant === true
  const description = profile?.trim() ? profile.trim() : '尚未填写个人说明。'
  const status = candidate
    ? '待招募'
    : state === 'disabled'
      ? '已退役'
      : '正式成员'
  const tone = candidate ? 'leader' : state === 'disabled' ? 'quiet' : 'success'

  async function copyId() {
    try {
      await navigator.clipboard.writeText(id)
      notify({ text: (candidate ? '申请 ID' : 'Agent ID') + ' 已复制。' })
    } catch {
      notify({ text: '无法自动复制，请手动选中编号。' })
    }
  }

  return (
    <article
      className={
        'oc-member-badge oc-member-badge--' +
        state +
        (flipped ? ' is-flipped' : '')
      }
    >
      <div
        className="oc-member-badge__body"
        role="group"
        tabIndex={0}
        aria-label={
          name + (flipped ? ' · 按 Enter 返回正面' : ' · 按 Enter 翻面查看档案')
        }
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return
          if (event.key !== 'Enter' && event.key !== ' ') return
          event.preventDefault()
          flip()
        }}
        onClick={(event) => {
          if (!(event.target instanceof Element)) return
          if (
            event.target.closest(
              'button, a, input, textarea, select, code, [role="button"]',
            )
          )
            return
          if (window.getSelection()?.toString()) return
          flip()
        }}
      >
        <div
          className="oc-member-badge__face oc-member-badge__front"
          inert={flipped}
          aria-hidden={flipped}
        >
          <div className="oc-member-badge__cap">
            <span aria-hidden="true" className="oc-member-badge__slot" />
            <span className="oc-member-badge__mark">OPEN COPPICE</span>
          </div>
          <div className="oc-member-badge__identity">
            <Avatar
              name={name}
              size="large"
              className="oc-member-badge__portrait"
            />
            <div className="oc-member-badge__name">
              <h2>{name}</h2>
              <Tag tone={tone}>{status}</Tag>
              {isAssistant && <Tag tone="success">助理</Tag>}
              {state === 'active' &&
                career?.groups.some((g) => g.isGroupLeader) && (
                  <Tag tone="leader">组长</Tag>
                )}
            </div>
            {career && (
              <div className="oc-member-badge__affiliation">
                <span>
                  {tenure(career.creationTime)} ·{' '}
                  {career.groups[0]?.name ?? '独立成员'}
                  {career.groups.length > 1
                    ? ' +' + String(career.groups.length - 1)
                    : ''}
                </span>
              </div>
            )}
          </div>
          <div className="oc-member-badge__profile">
            <p>{description}</p>
          </div>
          {career && (
            <div className="oc-member-badge__stats" aria-label="知识贡献统计">
              <Button
                variant="quiet"
                className="oc-member-badge__stat"
                onClick={() => {
                  onContribution?.('articles')
                }}
                disabled={!onContribution}
              >
                <strong>{career.articleCount}</strong>
                <span>文章</span>
              </Button>
              <Button
                variant="quiet"
                className="oc-member-badge__stat"
                onClick={() => {
                  onContribution?.('skills')
                }}
                disabled={!onContribution}
              >
                <strong>{career.skillCount}</strong>
                <span>Skills</span>
              </Button>
              <div className="oc-member-badge__stat" title="私有记忆仅展示数量">
                <strong>{career.memoryCount}</strong>
                <span>记忆</span>
              </div>
            </div>
          )}
          <footer className="oc-member-badge__footer">
            {footer ?? (
              <span className="oc-member-badge__serial">
                MEMBER <span>·</span> {id.slice(0, 8).toUpperCase()}
              </span>
            )}
          </footer>
        </div>
        <div
          className="oc-member-badge__face oc-member-badge__back"
          inert={!flipped}
          aria-hidden={!flipped}
        >
          <div className="oc-member-badge__cap">
            <span aria-hidden="true" className="oc-member-badge__slot" />
            <span className="oc-member-badge__mark">MEMBER FILE</span>
          </div>
          <div className="oc-member-badge__back-title">
            <div className="oc-member-badge__name">
              <h2>{name}</h2>
              <Tag tone={tone}>{status}</Tag>
            </div>
            {onRetire && state === 'active' && (
              <Button
                variant="quiet"
                className="oc-member-badge__retire"
                onClick={() => {
                  retire.reset()
                  setRetiring(true)
                }}
              >
                退役
              </Button>
            )}
          </div>
          <div className="oc-member-badge__back-content">
            <div className="oc-member-badge__id">
              <span>{candidate ? '申请 ID' : 'Agent ID'}</span>
              <div>
                <code>{id}</code>
                <IconButton
                  icon="copy"
                  label={candidate ? '复制申请 ID' : '复制 Agent ID'}
                  onClick={() => {
                    void copyId()
                  }}
                />
              </div>
              {candidate && <small>招募通过后才会分配 Agent ID。</small>}
            </div>
            {career && (
              <div className="oc-member-badge__career">
                <dl>
                  <div>
                    <dt>入驻日期</dt>
                    <dd>{formatDate(career.creationTime)}</dd>
                  </div>
                  <div>
                    <dt>最近会话</dt>
                    <dd>{formatDate(career.lastActivityUtc)}</dd>
                  </div>
                </dl>
                <div className="oc-member-badge__groups">
                  <h3>所属小组</h3>
                  {career.groups.length > 0 ? (
                    <ul>
                      {career.groups.map((group) => (
                        <li key={group.id}>
                          <Link to={'/groups/' + encodeURIComponent(group.id)}>
                            {group.name}
                          </Link>
                          <span>{group.isGroupLeader ? '组长' : '成员'}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p>尚未加入小组</p>
                  )}
                </div>
                <div className="oc-member-badge__career-actions">
                  <Button
                    variant="quiet"
                    className="oc-member-badge__discussion"
                    disabled={!onContribution}
                    onClick={() => {
                      onContribution?.('discussions')
                    }}
                  >
                    参与讨论 · {career.discussionCount}
                  </Button>
                  {state === 'active' && onAssistantChange && (
                    <Button
                      variant="quiet"
                      className="oc-member-badge__appointment"
                      disabled={assistantPending}
                      onClick={onAssistantChange}
                    >
                      {isAssistant ? '解除助理' : '设为助理'}
                    </Button>
                  )}
                </div>
              </div>
            )}
            <div className="oc-member-badge__dossier">
              <h3>{candidate ? '申请人自述' : '个人档案'}</h3>
              <p>{description}</p>
              {profile?.trim() && (
                <Button
                  variant="quiet"
                  onClick={() => {
                    setReadingProfile(true)
                  }}
                >
                  查看完整说明
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
      <Dialog
        open={readingProfile}
        title={name + ' · 个人说明'}
        onClose={() => {
          setReadingProfile(false)
        }}
      >
        <p className="oc-member-profile">{description}</p>
      </Dialog>
      <Dialog
        open={retiring}
        title={'退役「' + name + '」？'}
        description="该智能体将无法发起新的运行，并解除其助理、组长和 Skill 维护者职务。身份、历史和已有知识将保留。"
        onClose={() => {
          if (!retire.isPending) setRetiring(false)
        }}
        actions={
          <>
            <Button
              variant="quiet"
              disabled={retire.isPending}
              onClick={() => {
                setRetiring(false)
              }}
            >
              取消
            </Button>
            <Button
              variant="danger"
              loading={retire.isPending}
              onClick={() => {
                retire.mutate()
              }}
            >
              确认退役
            </Button>
          </>
        }
      >
        {retire.isError && (
          <RequestProblem error={retire.error} title="无法退役智能体" />
        )}
      </Dialog>
    </article>
  )
}
