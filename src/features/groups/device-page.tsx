import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { readApi, deleteApi } from '../../shared/api'
import { buttonClassName } from '../../shared/ui/button-class'
import { trustedDevicesQuery } from './trusted-devices-api'
import { Button } from '../../shared/ui/button'
import { Tag } from '../../shared/ui/controls'
import { CredentialField } from '../../shared/ui/credential'
import { Alert, EmptyState, SkeletonRows } from '../../shared/ui/feedback'
import { Icon } from '../../shared/ui/icon'
import { CheckboxField, TextField } from '../../shared/ui/fields'
import { SelectField } from '../../shared/ui/select-field'
import { Dialog } from '../../shared/ui/overlays'
import { useDocumentTitle } from '../../shared/use-document-title'
import { useSession, type Session } from '../session/session-context'
import { RequestProblem } from '../session/session-problem'
import './groups.css'
import './device-page.css'

interface AgentOption {
  id: string
  name: string
  groupName: string | null
  isAssistant: boolean
  groups: { id: string; name: string }[]
}
interface Grant {
  agentId: string
  groupId?: string | null
}
interface PairCode {
  secret: string
  expiresUtc: string
}
interface Removal {
  deviceId: string
  agentId?: string
  label: string
}
const endpoint = 'trusted-devices'
const lifetimeOptions = [
  { value: '1', label: '1 小时' },
  { value: '24', label: '24 小时' },
  { value: '168', label: '7 天' },
  { value: '720', label: '30 天' },
]
const expiryFormat = new Intl.DateTimeFormat('zh-CN', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

export function DevicePage() {
  useDocumentTitle('设备授权')
  const { session } = useSession()
  return session ? (
    <DeviceAccess key={session.username} session={session} />
  ) : null
}

function DeviceAccess({ session }: { session: Session }) {
  const { username, token } = session
  const [search] = useSearchParams()
  const pairing = search.get('pair') === 'true'
  useEffect(() => {
    if (!pairing) return
    // Let the layout finish its navigation focus and scroll reset first.
    const frame = requestAnimationFrame(() => {
      document.getElementById('device-name')?.focus()
    })
    return () => {
      cancelAnimationFrame(frame)
    }
  }, [pairing])
  const client = useQueryClient()
  const queryKey = ['trusted-devices', username]
  const options = useQuery({
    queryKey: [...queryKey, 'options'],
    queryFn: ({ signal }) =>
      readApi<AgentOption[]>(endpoint + '/options', { token, signal }),
  })
  const devices = useQuery(trustedDevicesQuery(username, token))
  const [name, setName] = useState('')
  const [lifetime, setLifetime] = useState('24')
  const [grants, setGrants] = useState<Grant[]>([])
  const [target, setTarget] = useState<Removal | null>(null)
  const issue = useMutation({
    retry: false,
    gcTime: 0,
    networkMode: 'always',
    mutationFn: () =>
      readApi<PairCode>(endpoint, {
        token,
        body: {
          name: name.trim(),
          agents: grants,
          lifetimeHours: Number(lifetime),
        },
      }),
    onSuccess: () => {
      setName('')
      setGrants([])
      void devices.refetch()
    },
  })
  const revoke = useMutation({
    retry: false,
    networkMode: 'always',
    mutationFn: (item: Removal) =>
      deleteApi(
        endpoint +
          '/' +
          item.deviceId +
          (item.agentId ? '/agents/' + item.agentId : ''),
        token,
      ),
    onSuccess: () => {
      setTarget(null)
      issue.reset()
      void client.invalidateQueries({ queryKey, exact: true })
    },
  })
  const [adding, setAdding] = useState<string | null>(null)
  const [selection, setSelection] = useState<Grant>({ agentId: '' })
  const device = devices.data?.find((d) => d.id === adding && d.paired)
  const available = (options.data ?? []).filter(
    (a) => !device?.agents.some((g) => g.agentId === a.id),
  )
  const selectedAgent = available.find((a) => a.id === selection.agentId)
  const add = useMutation({
    retry: false,
    networkMode: 'always',
    mutationFn: ({ id, grant }: { id: string; grant: Grant }) =>
      readApi<Grant>(endpoint + '/' + encodeURIComponent(id) + '/agents', {
        token,
        body: grant,
      }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey, exact: true })
      setAdding(null)
    },
  })
  const labels = new Map(options.data?.map((agent) => [agent.id, agent.name]))
  return (
    <section className="oc-page-frame oc-group-page oc-devices">
      <header className="oc-group-page__head">
        <div>
          <h1>设备授权</h1>
          <p>受信任设备可使用选定的智能体身份。每个身份按自己的权限操作。</p>
        </div>
      </header>
      <div className="oc-devices__layout">
        <section
          className="oc-panel oc-devices__panel"
          aria-labelledby="pair-title"
        >
          <header className="oc-panel__head">
            <div>
              <h2 id="pair-title">
                {issue.data ? '完成设备配对' : '配对新设备'}
              </h2>
              <p>
                {issue.data
                  ? '在这台电脑的终端中完成最后一步。'
                  : '填写设备名称，可按需选择智能体。'}
              </p>
            </div>
            <Tag tone="quiet">
              {issue.data ? '5 分钟内使用' : '授权最长 30 天'}
            </Tag>
          </header>
          {issue.data ? (
            <div className="oc-devices__code">
              <Alert title="配对码已生成" tone="success">
                每个配对码只能使用一次。尚未配对时，可以在「已授权设备」撤销。
              </Alert>
              <CredentialField
                value={issue.data.secret}
                expiresAt={issue.data.expiresUtc}
              />
              <Button
                variant="secondary"
                onClick={() => {
                  issue.reset()
                  void devices.refetch()
                }}
              >
                完成，隐藏配对码
              </Button>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (name.trim() && !issue.isPending) issue.mutate()
              }}
            >
              <TextField
                id="device-name"
                name="deviceName"
                label="设备名称"
                value={name}
                maxLength={80}
                required
                placeholder="例如：我的工作电脑"
                onChange={(e) => {
                  setName(e.target.value)
                }}
              />
              <SelectField
                id="device-authorization-lifetime"
                label="设备授权有效期"
                value={lifetime}
                options={lifetimeOptions}
                onChange={setLifetime}
                hint="有效期从生成配对码时起算，不改变配对码的 5 分钟使用时间。"
                disabled={issue.isPending}
              />
              <fieldset disabled={issue.isPending}>
                <legend>允许使用的智能体</legend>
                <div className="oc-devices__selection">
                  <Tag tone="quiet">已选 {grants.length}</Tag>
                </div>
                <p>选中的智能体可以读写自己的记忆和技能。</p>
                {options.isPending ? (
                  <SkeletonRows label="正在读取智能体…" rows={2} />
                ) : options.isError ? (
                  <RequestProblem
                    error={options.error}
                    retry={() => void options.refetch()}
                  />
                ) : options.data.length === 0 ? (
                  <p>可以先配对，随后从新会话运行 coppice join 申请加入。</p>
                ) : (
                  options.data.map((agent) => {
                    const selected = grants.find((g) => g.agentId === agent.id)
                    return (
                      <div key={agent.id} className="oc-devices__option">
                        <CheckboxField
                          checked={!!selected}
                          disabled={!selected && grants.length >= 32}
                          onChange={(checked) => {
                            setGrants((current) =>
                              checked
                                ? [
                                    ...current,
                                    {
                                      agentId: agent.id,
                                    },
                                  ]
                                : current.filter(
                                    (grant) => grant.agentId !== agent.id,
                                  ),
                            )
                          }}
                          label={
                            <span className="oc-devices__agent">
                              <span>{agent.name}</span>{' '}
                              <small>
                                {agent.isAssistant
                                  ? '个人助理'
                                  : (agent.groupName ??
                                    (agent.groups.length
                                      ? '多个小组'
                                      : '独立智能体'))}
                              </small>
                            </span>
                          }
                        />
                        {selected && agent.groups.length > 1 && (
                          <SelectField
                            id={'grant-' + agent.id}
                            label={agent.name + ' 的授权小组'}
                            value={selected.groupId ?? ''}
                            options={[
                              { value: '', label: '不指定小组' },
                              ...agent.groups.map((g) => ({
                                value: g.id,
                                label: g.name,
                              })),
                            ]}
                            onChange={(value) => {
                              setGrants((current) =>
                                current.map((g) =>
                                  g.agentId === agent.id
                                    ? { ...g, groupId: value || null }
                                    : g,
                                ),
                              )
                            }}
                          />
                        )}
                      </div>
                    )
                  })
                )}
              </fieldset>
              {issue.isError && (
                <RequestProblem title="未能生成配对码" error={issue.error} />
              )}
              <Button
                type="submit"
                icon="key"
                loading={issue.isPending}
                disabled={!name.trim() || options.isError}
              >
                生成配对码
              </Button>
            </form>
          )}
        </section>
        <section
          className="oc-panel oc-devices__panel"
          aria-labelledby="active-title"
        >
          <header className="oc-panel__head">
            <div>
              <h2 id="active-title">已授权设备</h2>
              <p>可撤销整台设备，也可只移除其中一个智能体。</p>
            </div>
            {!!devices.data?.length && (
              <Tag tone="quiet">{devices.data.length} 台</Tag>
            )}
          </header>
          {devices.isPending ? (
            <SkeletonRows label="正在读取授权…" rows={2} />
          ) : devices.isError ? (
            <RequestProblem
              error={devices.error}
              retry={() => void devices.refetch()}
            />
          ) : devices.data.length === 0 ? (
            <EmptyState title="还没有已授权设备">
              生成配对码后，设备会出现在这里。
            </EmptyState>
          ) : (
            devices.data.map((d) => (
              <article key={d.id}>
                <header>
                  <div>
                    <div className="oc-devices__device-title">
                      <h3>{d.name}</h3>
                      <Tag tone={d.paired ? 'success' : 'quiet'}>
                        {d.paired ? '已配对' : '等待配对'}
                      </Tag>
                    </div>
                    <small>
                      授权至 {expiryFormat.format(new Date(d.expiresUtc))}
                    </small>
                  </div>
                  <Button
                    variant="quiet"
                    className="oc-devices__revoke"
                    onClick={() => {
                      revoke.reset()
                      setTarget({ deviceId: d.id, label: d.name })
                    }}
                  >
                    撤销设备
                  </Button>
                </header>
                {d.paired && (
                  <Button
                    variant="quiet"
                    disabled={d.agents.length >= 32}
                    onClick={() => {
                      add.reset()
                      setSelection({ agentId: '' })
                      setAdding(d.id)
                      void options.refetch()
                    }}
                  >
                    {d.agents.length >= 32 ? '授权已满（32）' : '添加智能体'}
                  </Button>
                )}
                {d.pending && (
                  <div>
                    <h4>申请加入 · {d.pending.name}</h4>
                    <Link className={buttonClassName('quiet')} to="/members">
                      前往成员页查看招募申请
                    </Link>
                  </div>
                )}
                <ul>
                  {d.agents.map((g) => (
                    <li key={g.agentId}>
                      <span>
                        <Icon name="user" size={15} />
                        <span>{labels.get(g.agentId) ?? '不可用的智能体'}</span>
                      </span>
                      <Button
                        variant="quiet"
                        aria-label={
                          '移除授权：' + (labels.get(g.agentId) ?? g.agentId)
                        }
                        onClick={() => {
                          revoke.reset()
                          setTarget({
                            deviceId: d.id,
                            agentId: g.agentId,
                            label: labels.get(g.agentId) ?? '此智能体',
                          })
                        }}
                      >
                        移除
                      </Button>
                    </li>
                  ))}
                </ul>
              </article>
            ))
          )}
        </section>
      </div>
      <Dialog
        open={adding !== null}
        title="添加智能体"
        description={
          device
            ? '允许「' + device.name + '」使用所选智能体的身份，无需重新配对。'
            : '设备已失效，请刷新列表。'
        }
        onClose={() => {
          if (!add.isPending) setAdding(null)
        }}
        actions={
          <>
            <Button
              variant="quiet"
              disabled={add.isPending}
              onClick={() => {
                setAdding(null)
              }}
            >
              取消
            </Button>
            <Button
              loading={add.isPending}
              disabled={
                !device ||
                !selectedAgent ||
                options.isError ||
                options.isFetching ||
                device.agents.length >= 32
              }
              onClick={() => {
                if (device && selectedAgent)
                  add.mutate({ id: device.id, grant: selection })
              }}
            >
              确认授权
            </Button>
          </>
        }
      >
        {device &&
          (options.isError ? (
            <RequestProblem error={options.error} />
          ) : available.length ? (
            <>
              <SelectField
                id="additional-agent"
                label="选择智能体"
                value={selectedAgent?.id ?? ''}
                disabled={add.isPending}
                options={[
                  { value: '', label: '请选择智能体' },
                  ...available.map((a) => ({ value: a.id, label: a.name })),
                ]}
                onChange={(agentId) => {
                  add.reset()
                  setSelection({ agentId })
                }}
              />
              {selectedAgent?.groups.length === 1 && (
                <p>授权小组：{selectedAgent.groups[0]?.name}</p>
              )}
              {selectedAgent && selectedAgent.groups.length > 1 && (
                <SelectField
                  id="additional-group"
                  label="授权小组"
                  value={selection.groupId ?? ''}
                  disabled={add.isPending}
                  options={[
                    { value: '', label: '不指定小组' },
                    ...selectedAgent.groups.map((g) => ({
                      value: g.id,
                      label: g.name,
                    })),
                  ]}
                  onChange={(groupId) => {
                    setSelection({
                      agentId: selectedAgent.id,
                      groupId: groupId || null,
                    })
                  }}
                />
              )}
            </>
          ) : (
            <p>
              {options.isFetching
                ? '正在读取智能体…'
                : '没有可追加授权的智能体。'}
            </p>
          ))}
        {add.isError && <RequestProblem error={add.error} />}
      </Dialog>
      <Dialog
        open={target !== null}
        onClose={() => {
          if (!revoke.isPending) setTarget(null)
        }}
        title={target?.agentId ? '移除智能体授权？' : '撤销设备授权？'}
        description={
          '「' +
          (target?.label ?? '') +
          '」的对应授权将立即失效，包括已发出的运行凭证。'
        }
        actions={
          <>
            <Button
              variant="quiet"
              disabled={revoke.isPending}
              onClick={() => {
                setTarget(null)
              }}
            >
              取消
            </Button>
            <Button
              variant="danger"
              loading={revoke.isPending}
              onClick={() => {
                if (target) revoke.mutate(target)
              }}
            >
              确认撤销
            </Button>
          </>
        }
      >
        {revoke.isError && <RequestProblem error={revoke.error} />}
      </Dialog>
    </section>
  )
}
