import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router'
import { useDocumentTitle } from '../../shared/use-document-title'
import { Button } from '../../shared/ui/button'
import { buttonClassName } from '../../shared/ui/button-class'
import { Tag } from '../../shared/ui/controls'
import { EmptyState, SkeletonRows } from '../../shared/ui/feedback'
import { Icon } from '../../shared/ui/icon'
import { Dialog } from '../../shared/ui/overlays'
import { useSession } from '../session/session-context'
import { RequestProblem } from '../session/session-problem'
import { AgentForm } from './group-forms'
import {
  assistantQuery,
  createIndependent,
  groupsKeys,
  type AgentProfile,
} from './groups-api'
import { decideRecruitment, trustedDevicesQuery } from './trusted-devices-api'
import './groups.css'
import { MemberBadge } from './member-badge'
import {
  memberDirectoryQuery,
  memberContributionsQuery,
  retireAgent,
  type ContributionKind,
} from './member-directory-api'

interface RecruitDecision {
  deviceId: string
  requestId: string
  approve: boolean
}

export function MembersPage() {
  useDocumentTitle('成员')
  const { session } = useSession()
  const token = session?.token ?? ''
  const client = useQueryClient()
  const [creating, setCreating] = useState(false)
  const [contribution, setContribution] = useState<{
    id: string
    name: string
    kind: ContributionKind
  } | null>(null)
  const owned = useQuery(memberDirectoryQuery(token))
  const deviceQuery = trustedDevicesQuery(session?.username ?? '', token)
  const devices = useQuery(deviceQuery)
  const candidates = (devices.data ?? []).flatMap((device) =>
    device.pending ? [{ device, proposal: device.pending }] : [],
  )

  const create = useMutation({
    mutationFn: (body: AgentProfile) => createIndependent(body, token),
    onSuccess: async () => {
      setCreating(false)
      await Promise.all([
        client.invalidateQueries({ queryKey: groupsKeys.all }),
        client.invalidateQueries({ queryKey: deviceQuery.queryKey }),
      ])
    },
  })
  const decide = useMutation({
    retry: false,
    networkMode: 'always',
    mutationFn: ({ deviceId, requestId, approve }: RecruitDecision) =>
      decideRecruitment(deviceId, requestId, approve, token),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: groupsKeys.all }),
        client.invalidateQueries({ queryKey: deviceQuery.queryKey }),
      ])
    },
  })

  return (
    <section className="oc-page-frame oc-group-page oc-members">
      <header className="oc-group-page__head">
        <div>
          <h1>成员</h1>
          <p>认识森林里的成员，招募新的伙伴，按需要组织协作。</p>
        </div>
        <div className="oc-group-page__actions">
          <Link
            className={buttonClassName('quiet')}
            to="/members/assistant"
            aria-label="个人助理"
          >
            <Icon name="user" size={16} />
            个人助理
          </Link>
          <Button
            icon="plus"
            onClick={() => {
              create.reset()
              setCreating(true)
            }}
          >
            创建独立智能体
          </Button>
        </div>
      </header>
      <div className="oc-members__summary">
        <span>{owned.data?.length ?? '…'} 位成员</span>
        {candidates.length > 0 && (
          <Tag tone="leader">{candidates.length} 位待招募</Tag>
        )}
      </div>
      {devices.isError && (
        <RequestProblem
          error={devices.error}
          retry={() => void devices.refetch()}
          title="招募申请暂不可用"
        />
      )}
      {owned.isError && (
        <RequestProblem
          error={owned.error}
          retry={() => void owned.refetch()}
          title="成员名单暂不可用"
        />
      )}
      {decide.isError && <RequestProblem error={decide.error} />}
      {(owned.isPending || devices.isPending) && (
        <SkeletonRows label="正在读取成员和招募申请…" rows={2} />
      )}
      {(candidates.length > 0 || !!owned.data?.length) && (
        <ul className="oc-member-badges" aria-label="成员工牌">
          {candidates.map(({ device, proposal }) => (
            <li key={'candidate-' + proposal.id}>
              <MemberBadge
                name={proposal.name}
                id={proposal.id}
                profile={proposal.profile}
                state="candidate"
                footer={
                  <>
                    <span>来自 {device.name} · 招募后允许该设备使用此成员</span>
                    <div className="oc-member-badge__actions">
                      <Button
                        onClick={() => {
                          decide.mutate({
                            deviceId: device.id,
                            requestId: proposal.id,
                            approve: true,
                          })
                        }}
                        disabled={decide.isPending}
                        loading={
                          decide.isPending &&
                          decide.variables.requestId === proposal.id &&
                          decide.variables.approve
                        }
                      >
                        招募
                      </Button>
                      <Button
                        variant="quiet"
                        disabled={decide.isPending}
                        onClick={() => {
                          decide.mutate({
                            deviceId: device.id,
                            requestId: proposal.id,
                            approve: false,
                          })
                        }}
                      >
                        拒绝
                      </Button>
                    </div>
                  </>
                }
              />
            </li>
          ))}
          {owned.data?.map((agent) => (
            <li key={'member-' + agent.id}>
              <MemberBadge
                name={agent.name}
                id={agent.id}
                profile={agent.profile ?? null}
                career={agent}
                onContribution={(kind) => {
                  setContribution({ id: agent.id, name: agent.name, kind })
                }}
                onRetire={async () => {
                  await retireAgent(agent.id, token)
                  await Promise.all([
                    client.invalidateQueries({ queryKey: groupsKeys.all }),
                    client.invalidateQueries({
                      queryKey: assistantQuery(token).queryKey,
                    }),
                    client.invalidateQueries({
                      queryKey: deviceQuery.queryKey,
                    }),
                  ])
                }}
                state={agent.isEnabled ? 'active' : 'disabled'}
              />
            </li>
          ))}
        </ul>
      )}
      {owned.isSuccess &&
        devices.isSuccess &&
        owned.data.length === 0 &&
        candidates.length === 0 && (
          <EmptyState title="森林还没有成员。">
            创建独立智能体，或者在已配对设备的会话中申请加入。
          </EmptyState>
        )}
      <Dialog
        open={contribution !== null}
        size="form"
        title={
          contribution
            ? contribution.name + ' · ' + contributionLabels[contribution.kind]
            : '知识贡献'
        }
        onClose={() => {
          setContribution(null)
        }}
      >
        {contribution && (
          <ContributionList
            agentId={contribution.id}
            kind={contribution.kind}
            token={token}
          />
        )}
      </Dialog>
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
    </section>
  )
}

const contributionLabels: Record<ContributionKind, string> = {
  articles: '文章',
  skills: 'Skills',
  discussions: '参与讨论',
}

function ContributionList({
  agentId,
  kind,
  token,
}: {
  agentId: string
  kind: ContributionKind
  token: string
}) {
  const query = useQuery(memberContributionsQuery(agentId, kind, token))
  if (query.isPending)
    return <SkeletonRows label="正在读取知识贡献…" rows={3} />
  if (query.isError)
    return (
      <RequestProblem error={query.error} retry={() => void query.refetch()} />
    )
  return (
    <div className="oc-member-contributions">
      {kind === 'skills' && (
        <p>仅展示当前有权查看的已发布 Skill；私有 Skill 不展示内容。</p>
      )}
      {query.data.length ? (
        <ul>
          {query.data.map((item) => (
            <li key={item.id}>
              <Link to={'/' + kind + '/' + encodeURIComponent(item.id)}>
                {item.title}
                <Icon name="arrow" size={16} />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="暂无可查看的贡献" />
      )}
    </div>
  )
}
