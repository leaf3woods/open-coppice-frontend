import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { useDocumentTitle } from '../../shared/use-document-title'
import { buttonClassName } from '../../shared/ui/button-class'
import { Button } from '../../shared/ui/button'
import { Tag } from '../../shared/ui/controls'
import { EmptyState, SkeletonRows } from '../../shared/ui/feedback'
import { Icon } from '../../shared/ui/icon'
import { Dialog } from '../../shared/ui/overlays'
import { useToast } from '../../shared/ui/toast-context'
import { useSession } from '../session/session-context'
import { RequestProblem } from '../session/session-problem'
import { AgentForm } from './group-forms'
import {
  assistantQuery,
  appointAssistant,
  createIndependent,
  groupsKeys,
  type AgentProfile,
} from './groups-api'
import { decideRecruitment, trustedDevicesQuery } from './trusted-devices-api'
import './groups.css'
import { MemberBadge } from './member-badge'
import { MemberConversationDialog } from '../conversations/conversation-page'
import { memberChatUrl } from '../conversations/member-chat-url'
import {
  memberDirectoryQuery,
  setMemberPin,
  type MemberDirectoryEntry,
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
  const { notify } = useToast()
  const [faces, setFaces] = useState<Record<string, boolean>>({})
  const [creating, setCreating] = useState(false)
  const [contribution, setContribution] = useState<{
    id: string
    name: string
    kind: ContributionKind
  } | null>(null)
  const directory = memberDirectoryQuery(token)
  const owned = useQuery(directory)
  const pin = useMutation({
    mutationFn: (agent: MemberDirectoryEntry) =>
      setMemberPin(agent.id, !agent.isPinned, token),
    onSuccess: () => client.invalidateQueries({ queryKey: directory.queryKey }),
  })
  const priority = (agent: MemberDirectoryEntry) =>
    !agent.isEnabled
      ? 3
      : agent.isAssistant
        ? 0
        : agent.groups.some((group) => group.isGroupLeader)
          ? 1
          : agent.isPinned
            ? 2
            : 3
  const members = owned.data ?? []
  const [params] = useSearchParams()
  const chatMember = params.get('chat')
  const sections = [
    {
      title: '助理、组长与置顶成员',
      items: members
        .filter((agent) => priority(agent) < 3)
        .sort((a, b) => priority(a) - priority(b)),
    },
    {
      title: '其他成员',
      items: members.filter((agent) => priority(agent) === 3),
    },
  ]
  const current = owned.data?.find(
    (agent) => agent.isEnabled && agent.isAssistant,
  )
  const [appointment, setAppointment] = useState<{
    id: string | null
    name: string
    previousName: string | undefined
  } | null>(null)
  const appoint = useMutation({
    retry: false,
    mutationFn: (id: string | null) => appointAssistant(token, id),
    onSuccess: (data) => {
      client.setQueryData(assistantQuery(token).queryKey, data)
      client.setQueryData(directory.queryKey, (members) =>
        members?.map((member) => ({
          ...member,
          isAssistant: member.id === data.agent?.id,
        })),
      )
      setAppointment(null)
      notify({
        text: data.agent
          ? data.agent.name + ' 已担任助理。'
          : '助理委任已解除。',
      })
      void client.invalidateQueries({ queryKey: ['workspace'] })
    },
  })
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
          <p>选择一位成员开始对话，或将常用成员置顶。</p>
        </div>
        <div className="oc-group-page__actions">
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
      {pin.isError && <RequestProblem error={pin.error} />}
      {candidates.length > 0 && (
        <section className="oc-member-section">
          <h2>待招募</h2>
          <ul className="oc-member-badges" aria-label="待招募">
            {candidates.map(({ device, proposal }) => (
              <li key={'candidate-' + proposal.id}>
                <MemberBadge
                  name={proposal.name}
                  id={proposal.id}
                  profile={proposal.profile}
                  state="candidate"
                  footer={
                    <>
                      <span>
                        来自 {device.name} · 招募后允许该设备使用此成员
                      </span>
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
          </ul>
        </section>
      )}
      {sections.map(
        (section) =>
          section.items.length > 0 && (
            <section className="oc-member-section" key={section.title}>
              <h2>
                {section.title} <span>{section.items.length}</span>
              </h2>
              <ul className="oc-member-badges" aria-label={section.title}>
                {section.items.map((agent) => (
                  <li key={'member-' + agent.id}>
                    <MemberBadge
                      name={agent.name}
                      id={agent.id}
                      profile={agent.profile ?? null}
                      career={agent}
                      face={{
                        flipped: faces[agent.id] ?? false,
                        toggle: () => {
                          setFaces((previous) => ({
                            ...previous,
                            [agent.id]: !previous[agent.id],
                          }))
                        },
                      }}
                      footer={
                        agent.isEnabled ? (
                          <div className="oc-member-badge__chat">
                            <Link
                              className={buttonClassName()}
                              to={memberChatUrl(agent.id)}
                              preventScrollReset
                            >
                              <Icon name="discussion" size={15} />
                              开始对话
                            </Link>
                            <Button
                              variant="quiet"
                              aria-pressed={agent.isPinned}
                              disabled={pin.isPending}
                              onClick={() => {
                                pin.mutate(agent)
                              }}
                            >
                              {agent.isPinned ? '取消置顶' : '置顶'}
                            </Button>
                          </div>
                        ) : undefined
                      }
                      onContribution={(kind) => {
                        setContribution({
                          id: agent.id,
                          name: agent.name,
                          kind,
                        })
                      }}
                      assistantPending={appoint.isPending}
                      onAssistantChange={() => {
                        appoint.reset()
                        setAppointment({
                          id: agent.isAssistant ? null : agent.id,
                          name: agent.name,
                          previousName: current?.name,
                        })
                      }}
                      onRetire={async () => {
                        await retireAgent(agent.id, token)
                        await Promise.all([
                          client.invalidateQueries({
                            queryKey: groupsKeys.all,
                          }),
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
            </section>
          ),
      )}
      {owned.isSuccess &&
        devices.isSuccess &&
        owned.data.length === 0 &&
        candidates.length === 0 && (
          <EmptyState title="森林还没有成员。">
            创建独立智能体，或者在已配对设备的会话中申请加入。
          </EmptyState>
        )}
      {chatMember && (
        <MemberConversationDialog
          member={chatMember}
          name={members.find((agent) => agent.id === chatMember)?.name}
        />
      )}
      <Dialog
        open={appointment !== null}
        title={
          appointment?.id
            ? '设「' + appointment.name + '」为助理？'
            : '解除「' + (appointment?.name ?? '') + '」的助理职务？'
        }
        description={
          appointment?.id
            ? appointment.previousName
              ? '将接替「' +
                appointment.previousName +
                '」，原助理自动解除职务。交接工作台保持不变，原成员的身份、资料和私人记忆仍然保留。'
              : '该成员将成为日常消息的第一位对接人，并获得交接工作台的访问权限。'
            : '只解除助理职务，保留成员身份、资料与私人记忆。交接工作台也会保留。'
        }
        onClose={() => {
          if (!appoint.isPending) setAppointment(null)
        }}
        actions={
          <>
            <Button
              variant="quiet"
              disabled={appoint.isPending}
              onClick={() => {
                setAppointment(null)
              }}
            >
              取消
            </Button>
            <Button
              variant={appointment?.id ? 'primary' : 'secondary'}
              loading={appoint.isPending}
              onClick={() => {
                if (appointment) appoint.mutate(appointment.id)
              }}
            >
              {appointment?.id ? '确认任命' : '确认解除'}
            </Button>
          </>
        }
      >
        {appoint.isError && (
          <RequestProblem error={appoint.error} title="未能更新助理职务" />
        )}
      </Dialog>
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
        <p>
          展示当前有权查看的已发布 Skill，包括所拥有智能体的私有
          Skill（仅供阅读）。
        </p>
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
