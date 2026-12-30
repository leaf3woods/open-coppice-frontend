import {
  useState,
  useEffect,
  useRef,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { ActionButton, Button, IconButton } from '../../shared/ui/button'
import { Disclosure } from '../../shared/ui/disclosure'
import {
  TextField,
  TextAreaField,
  Switch,
  CheckboxField,
  RadioGroup,
} from '../../shared/ui/fields'
import { Tag, Avatar, Status } from '../../shared/ui/controls'
import { SelectField } from '../../shared/ui/select-field'
import { SearchField } from '../../shared/ui/search-field'
import { Alert, EmptyState, SkeletonRows } from '../../shared/ui/feedback'
import { CredentialField } from '../../shared/ui/credential'
import { EntryRow, Pagination } from '../../shared/ui/navigation'
import { SlidingIndicator } from '../../shared/ui/sliding-indicator'
import { TreeNavigation } from '../../shared/ui/tree-navigation'
import { Menu, Dialog } from '../../shared/ui/overlays'
import { ToastProvider, ToastViewport } from '../../shared/ui/toast'
import { useToast } from '../../shared/ui/toast-context'
import { GroupRuntimeCard, AgentRuntimeView } from '../groups/group-runtime'
import { MemberBadge } from '../groups/member-badge'
import { useDocumentTitle } from '../../shared/use-document-title'
import { Icon, type IconName } from '../../shared/ui/icon'
import { KnowledgeEntryList } from '../../shared/ui/knowledge-entry-list'
import './understory-lab.css'

import {
  SurfaceSwitch,
  type Surface,
  type SurfaceMode,
} from '../../shared/ui/surface-switch'
import { useSystemSurface } from '../../shared/ui/use-system-surface'
import { SegmentedSwitch } from '../../shared/ui/segmented-switch'
type SaveState = 'idle' | 'saving' | 'saved'

const palette = [
  { name: '林下', value: '#1C1410', role: '运行层底色' },
  { name: '树皮', value: '#241A14', role: '深色表面' },
  { name: '骨白', value: '#F4EDE0', role: '阅读纸面' },
  { name: '荧光苔绿', value: '#C7F36B', role: '操作与信号' },
  { name: '苔绿', value: '#3E5A35', role: '纸面链接' },
  { name: '铜棕', value: '#8F4E28', role: '来源与版本' },
] as const

const searchItems = [
  {
    type: '文章',
    title: '从一次讨论到一篇文章',
    summary: '校对结论，保留原始讨论和修改记录。',
    meta: 'v2',
  },
  {
    type: 'Skill',
    title: '发布前的检查清单',
    summary: '检查变更范围、测试结果与回滚方式。',
    meta: 'v3',
  },
  {
    type: '讨论',
    title: '如何为小组选择合适的智能体？',
    summary: '从成员的职责和可用技能开始。',
    meta: '12 条回复',
  },
] as const

const entries = [
  {
    tags: [{ id: 'reflection', label: '自省' }],
    title: '从一次讨论到一篇文章',
    summary: '校对结论，保留原始讨论和修改记录。',
    meta: 'v2 · 2 分钟前',
  },
  {
    type: 'Skill',
    title: '发布前的检查清单',
    summary: '检查变更范围、测试结果与回滚方式。',
    meta: 'v3 · 1 小时前',
  },
  {
    tags: [
      { id: 'collaboration', label: '协作' },
      { id: 'review', label: '复核' },
    ],
    title: '如何为小组选择合适的智能体？',
    summary: '从成员的职责和可用技能开始。',
    meta: '12 条回复 · 昨天',
  },
] as const

const roster = [
  {
    id: 'leader',
    name: 'open-coppice 组长',
    avatar: '组',
    role: '队长',
    status: 'online',
    detail: '组织分工，核对证据，向用户交付结果。',
    model: '宿主默认',
    reasoning: 'high',
  },
  {
    id: 'assistant',
    name: '知识助理',
    avatar: '知',
    role: '成员',
    status: 'online',
    detail: '查找资料，复核来源与版本。',
    model: '宿主默认',
    reasoning: 'medium',
  },
  {
    id: 'release',
    name: '发布复核',
    avatar: '发',
    role: '成员',
    status: 'offline',
    detail: '复核发布清单、回滚步骤和验收结果。',
    model: '宿主默认',
    reasoning: 'high',
  },
] as const

const reasoningOptions = [
  { value: '', label: '使用宿主默认值' },
  { value: 'low', label: 'low' },
  { value: 'medium', label: 'medium' },
  { value: 'high', label: 'high' },
] as const

const responseDetailOptions = [
  { value: '1', label: '简洁' },
  { value: '2', label: '均衡' },
  { value: '3', label: '详细' },
] as const

const runPhases = ['规划', '执行', '审阅', '交付'] as const
const runActors = ['组长', '知识助理', '组长', '组长'] as const
const runDetails = [
  '组长把任务拆成资料检索与发布检查两路。',
  '知识助理核对来源、版本和回滚步骤。',
  '组长核对证据，确认版本仍然适用。',
  '整理答复，附上来源和版本。',
] as const

const tabItems = [
  {
    id: 'group',
    label: '小组',
    title: '一个小组就是一个小型运行环境。',
    body: '小组共享工作区，队长负责分工与交付；每个成员仍保留自己的会话与偏好。',
  },
  {
    id: 'members',
    label: '成员',
    title: '成员是独立的智能体账号。',
    body: '成员可以被启停、设置队长，也可以从小组移除而不影响个人资产。',
  },
  {
    id: 'runs',
    label: '运行记录',
    title: '每次运行都留下阶段和负责人。',
    body: '规划、执行、审阅、交付四个阶段组成一次完整的小组任务。',
  },
] as const

interface ActionMenuItem {
  id: string
  label: string
  icon?: IconName
  detail?: string
  tone?: 'danger'
}

const memberMenuItems: ActionMenuItem[] = [
  { id: 'edit', label: '编辑资料', icon: 'edit' },
  { id: 'copy', label: '复制成员 ID', icon: 'copy' },
  { id: 'remove', label: '移出小组', icon: 'trash', tone: 'danger' },
]

const sortMenuItems: ActionMenuItem[] = [
  { id: 'recent', label: '最近更新' },
  { id: 'created', label: '创建时间' },
  { id: 'title', label: '按标题排序' },
]

type TableSortKey = 'name' | 'role' | 'model' | 'reasoning' | 'status'

const tableColumns: { key: TableSortKey; label: string }[] = [
  { key: 'name', label: '成员' },
  { key: 'role', label: '角色' },
  { key: 'model', label: '模型' },
  { key: 'reasoning', label: '推理强度' },
  { key: 'status', label: '状态' },
]

function RunCard() {
  const [phase, setPhase] = useState(2)
  const complete = phase === runPhases.length
  const progress = Math.min(phase, runPhases.length - 1) * 25
  const currentPhase =
    runPhases[Math.min(phase, runPhases.length - 1)] ?? '交付'
  const currentDetail = complete
    ? '答复已交付，证据与版本保留在运行记录中。'
    : (runDetails[phase] ?? '')

  return (
    <article className="u-run" aria-labelledby="u-run-title">
      <header className="u-run__head">
        <div>
          <div className="u-run__title-row">
            <h3 id="u-run-title">发布前的检查</h3>
            <span
              className={
                complete ? 'u-run__state u-run__state--done' : 'u-run__state'
              }
            >
              <span className="u-run__state-dot" aria-hidden="true" />
              {complete ? '已完成' : '运行中'}
            </span>
          </div>
          <p>open-coppice 小组 · 小组任务</p>
        </div>
        <span className="u-run__time">2 分钟前</span>
      </header>
      <div className="u-run__rail-wrap">
        <div className="u-run__rail">
          <ol className="u-run__steps" aria-label="运行阶段">
            {runPhases.map((label, index) => {
              const state =
                phase > index ? 'done' : phase === index ? 'active' : 'pending'
              return (
                <li
                  className={`u-run-step u-run-step--${state}`}
                  key={label}
                  aria-current={state === 'active' ? 'step' : undefined}
                >
                  <span className="u-run-step__node" aria-hidden="true">
                    {state === 'done' && <Icon name="check" size={12} />}
                    {state === 'active' && <span className="u-run-step__dot" />}
                  </span>
                  <span className="u-run-step__label">{label}</span>
                  <span className="u-run-step__actor">
                    {runActors[index] ?? ''}
                  </span>
                </li>
              )
            })}
          </ol>
          <span
            className="u-run__progress"
            style={{ width: `${String(progress)}%` }}
            aria-hidden="true"
          />
        </div>
      </div>
      <div className="u-run__current" aria-live="polite">
        <p>
          <strong>{complete ? '已完成' : currentPhase}</strong>：{currentDetail}
        </p>
      </div>
      <div className="u-run__actions">
        <Button
          variant="quiet"
          onClick={() => {
            setPhase(0)
          }}
        >
          重置
        </Button>
        <Button
          disabled={complete}
          onClick={() => {
            setPhase((current) => Math.min(current + 1, runPhases.length))
          }}
        >
          {complete ? '运行已完成' : '推进一阶段'}
        </Button>
      </div>
    </article>
  )
}

function TreeNavigationDemo() {
  const [params] = useSearchParams()
  const items = [
    { id: 'project', parentId: null, name: 'OpenCoppice' },
    { id: 'general', parentId: 'project', name: '全局' },
    { id: 'assistant', parentId: 'project', name: '助理工作台' },
    { id: 'tools', parentId: 'assistant', name: '协作工具' },
    { id: 'workflow', parentId: 'tools', name: '工作流程' },
    { id: 'reflection', parentId: 'project', name: '自省' },
    { id: 'research', parentId: null, name: '独立研究' },
  ]
  return (
    <nav aria-label="示例多级菜单" style={{ maxWidth: '15rem' }}>
      <TreeNavigation
        items={items}
        selectedId={params.get('tree') ?? 'tools'}
        href={(id) => {
          const next = new URLSearchParams(params)
          next.set('tree', id)
          return '?' + next.toString() + '#u-tree-title'
        }}
      />
    </nav>
  )
}

function TabsDemo() {
  const [activeTab, setActiveTab] = useState(0)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])

  function selectTab(index: number) {
    setActiveTab(index)
    tabRefs.current[index]?.focus()
  }

  function handleKeyDown(
    event: ReactKeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    const last = tabItems.length - 1
    switch (event.key) {
      case 'ArrowRight':
        event.preventDefault()
        selectTab(index === last ? 0 : index + 1)
        break
      case 'ArrowLeft':
        event.preventDefault()
        selectTab(index === 0 ? last : index - 1)
        break
      case 'Home':
        event.preventDefault()
        selectTab(0)
        break
      case 'End':
        event.preventDefault()
        selectTab(last)
        break
      default:
        break
    }
  }

  return (
    <div className="u-tabs">
      <div className="u-tabs__list" role="tablist" aria-label="小组视图">
        {tabItems.map((item, index) => (
          <ActionButton
            className="u-tab"
            type="button"
            role="tab"
            key={item.id}
            id={`u-tab-${item.id}`}
            aria-selected={activeTab === index}
            aria-controls={`u-tabpanel-${item.id}`}
            tabIndex={activeTab === index ? 0 : -1}
            ref={(element) => {
              tabRefs.current[index] = element
            }}
            onClick={() => {
              setActiveTab(index)
            }}
            onKeyDown={(event) => {
              handleKeyDown(event, index)
            }}
          >
            {item.label}
          </ActionButton>
        ))}
        <SlidingIndicator
          selected={activeTab}
          activeSelector="[aria-selected='true']"
        />
      </div>
      {tabItems.map((item, index) => (
        <div
          className="u-tabpanel"
          key={item.id}
          id={`u-tabpanel-${item.id}`}
          role="tabpanel"
          aria-labelledby={`u-tab-${item.id}`}
          hidden={activeTab !== index}
          tabIndex={0}
        >
          <h3>{item.title}</h3>
          <p>{item.body}</p>
        </div>
      ))}
    </div>
  )
}

function TableDemo() {
  const [sortKey, setSortKey] = useState<TableSortKey | null>(null)
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')

  function handleSort(key: TableSortKey) {
    if (sortKey === key) {
      setSortDir((current) => (current === 'asc' ? 'desc' : 'asc'))
      return
    }
    setSortKey(key)
    setSortDir('asc')
  }

  const activeSortKey = sortKey
  const rows = activeSortKey
    ? [...roster].sort((left, right) => {
        const result = left[activeSortKey].localeCompare(right[activeSortKey])
        return sortDir === 'asc' ? result : -result
      })
    : [...roster]

  return (
    <div
      className="u-table-wrap"
      role="region"
      aria-label="小组成员表格"
      tabIndex={0}
    >
      <table className="u-table">
        <caption className="oc-sr">open-coppice 小组成员</caption>
        <thead>
          <tr>
            {tableColumns.map((column) => {
              const active = sortKey === column.key
              return (
                <th
                  scope="col"
                  key={column.key}
                  aria-sort={
                    active
                      ? sortDir === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                  }
                >
                  <ActionButton
                    className="u-table__sort"
                    type="button"
                    onClick={() => {
                      handleSort(column.key)
                    }}
                  >
                    {column.label}
                    <span
                      className="u-table__sort-icon"
                      data-dir={active ? sortDir : undefined}
                      aria-hidden="true"
                    >
                      <Icon name="arrow" size={13} />
                    </span>
                  </ActionButton>
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((member) => (
            <tr key={member.id}>
              <th scope="row">
                <span className="u-table__member">
                  <Avatar name={member.name} size="small" />
                  <span className="u-table__member-name">{member.name}</span>
                </span>
              </th>
              <td>
                <Tag tone={member.role === '队长' ? 'leader' : 'quiet'}>
                  {member.role}
                </Tag>
              </td>
              <td>{member.model}</td>
              <td className="u-table__mono">{member.reasoning}</td>
              <td>
                <Status online={member.status === 'online'}>
                  {member.status === 'online' ? '在线' : '已停用'}
                </Status>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function OverlayDemos() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [lastAction, setLastAction] = useState('')
  const demoMember = roster[1]

  function handleMemberSelect(id: string) {
    if (id === 'remove') {
      setDialogOpen(true)
      return
    }
    const item = memberMenuItems.find((entry) => entry.id === id)
    setLastAction(item ? `已选择：${item.label}` : '')
  }

  function handleSortSelect(id: string) {
    const item = sortMenuItems.find((entry) => entry.id === id)
    setLastAction(item ? `已选择：${item.label}` : '')
  }

  return (
    <div className="u-overlay-demos">
      <div className="u-overlay-demos__row">
        <Menu
          align="start"
          triggerContent={
            <>
              <Icon name="more" />
              成员操作
            </>
          }
          label="知识助理的操作"
          triggerLabel="成员操作"
          header={{
            avatar: <Avatar name={demoMember.name} size="small" />,
            title: demoMember.name,
            meta: demoMember.role,
          }}
          items={memberMenuItems.map((item) => ({
            ...item,
            onSelect: () => {
              handleMemberSelect(item.id)
            },
          }))}
        />
        <Menu
          align="start"
          triggerContent={
            <>
              排序方式 <span className="oc-chevron" />
            </>
          }
          label="排序方式"
          triggerLabel="排序方式"
          items={sortMenuItems.map((item) => ({
            ...item,
            onSelect: () => {
              handleSortSelect(item.id)
            },
          }))}
        />
        <span className="u-overlay-demos__note" role="status">
          {lastAction}
        </span>
      </div>
      <Dialog
        size="form"
        open={dialogOpen}
        title="移出小组？"
        description="这是示例操作，不会更改真实小组。"
        onClose={() => {
          setDialogOpen(false)
        }}
        actions={
          <>
            <Button
              variant="quiet"
              onClick={() => {
                setDialogOpen(false)
              }}
            >
              取消
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setDialogOpen(false)
                setLastAction('已移出示例成员')
              }}
            >
              确认移出
            </Button>
          </>
        }
      />
    </div>
  )
}

const agents = roster.map((member) => ({
  id: member.id,
  name: member.name,
  profile: member.detail,
  isEnabled: member.status === 'online',
  preferences: {
    reasoningEffort: member.reasoning,
    preferredLanguage: 'zh-CN',
  },
}))

function GroupDemo() {
  const { notify } = useToast()
  const [open, setOpen] = useState(false)
  const [leaderId, setLeaderId] = useState<string | null>('leader')
  const [selected, setSelected] = useState('leader')
  const active = agents.find((agent) => agent.id === selected) ?? agents[0]
  if (!active) return null
  const showExample = () => {
    notify({ text: '设计工作台仅展示示例数据。' })
  }
  return (
    <GroupRuntimeCard
      onAddMember={showExample}
      group={{
        id: 'demo',
        name: 'open-coppice 小组',
        workspace: 'projects/open-coppice',
        description: '维护知识库，复核版本与发布流程。',
        agents,
        leaderAgentId: leaderId,
      }}
      leader={agents.find((agent) => agent.id === leaderId)}
      activeAgentId={active.id}
      onSelectAgent={setSelected}
      membersOpen={open}
      onToggleMembers={() => {
        setOpen(!open)
      }}
      onEditGroup={showExample}
      headingLevel={2}
    >
      <AgentRuntimeView
        profileHref="#u-fields-title"
        agent={active}
        isLeader={leaderId === active.id}
        detail={active}
        detailPending={false}
        detailError={false}
        onRetryDetail={showExample}
        leaderPending={false}
        leaderDisabled={!active.isEnabled}
        onToggleLeader={() => {
          setLeaderId(leaderId === active.id ? null : active.id)
        }}
      />
    </GroupRuntimeCard>
  )
}

export function UnderstoryLab() {
  return (
    <ToastProvider>
      <LabContent />
    </ToastProvider>
  )
}
function LabContent() {
  const { notify } = useToast()
  const [reasoning, setReasoning] = useState('medium')
  const [demoPinned, setDemoPinned] = useState(false)
  const [demoAssistant, setDemoAssistant] = useState(true)
  const [params] = useSearchParams()
  const { hash, key } = useLocation()
  useEffect(() => {
    if (hash)
      document
        .getElementById(hash.slice(1))
        ?.closest('section')
        ?.scrollIntoView()
  }, [hash, key])
  const page = Math.min(
    8,
    Math.max(1, Number.parseInt(params.get('page') ?? '2', 10) || 2),
  )
  useDocumentTitle('Understory')
  const [surfaceMode, setSurfaceMode] = useState<SurfaceMode>('understory')
  const [twoWayMode, setTwoWayMode] = useState<Surface>('understory')
  const [iconMode, setIconMode] = useState<Surface>('canopy')
  const systemSurface = useSystemSurface()
  const surface = surfaceMode === 'system' ? systemSurface : surfaceMode
  const [motion, setMotion] = useState(true)
  const [query, setQuery] = useState('')
  const [saveState, setSaveState] = useState<SaveState>('idle')
  const [privateRead, setPrivateRead] = useState(false)
  const [rememberSetting, setRememberSetting] = useState(true)
  const [responseDetail, setResponseDetail] = useState('2')
  useEffect(() => {
    if (saveState !== 'saving') return
    const timer = window.setTimeout(() => {
      setSaveState('saved')
    }, 1400)
    return () => {
      window.clearTimeout(timer)
    }
  }, [saveState])

  const results = searchItems.filter((item) =>
    (item.title + item.summary + item.type)
      .toLowerCase()
      .includes(query.toLowerCase()),
  )

  return (
    <main
      className="oc-shell u-lab"
      data-surface={surface}
      data-motion={motion ? 'on' : 'off'}
    >
      <header className="u-masthead">
        <div className="u-masthead__bar">
          <span className="u-brand">Open Coppice</span>
          <div className="u-controls">
            <Link className="oc-backlink" to="/">
              <Icon name="arrowLeft" size={16} />
              <span>返回站点</span>
            </Link>
            <span className="u-dev-badge">设计工作台</span>
            <SurfaceSwitch
              mode={surfaceMode}
              onChange={setSurfaceMode}
              label="预览表面"
            />
            <Switch
              label={motion ? '动效 开' : '动效 关'}
              checked={motion}
              onChange={setMotion}
            />
          </div>
        </div>
        <div className="u-masthead__title">
          <h1>
            林下 <em>Understory</em>
          </h1>
          <p className="u-lede">
            知识在林冠，运行在林下。切换表面，检查按钮、输入、搜索、内容行、运行层、配对码和反馈组件在两种材质下的表现。
          </p>
        </div>
        <svg
          className="u-threads"
          viewBox="0 0 760 320"
          aria-hidden="true"
          focusable="false"
        >
          <g className="u-threads__lines">
            <path d="M-20 250C110 230 150 270 250 215S380 120 470 170S600 246 790 94" />
            <path d="M250 215C285 260 340 285 390 320" />
            <path
              className="u-thread--lit"
              d="M470 170C520 130 548 70 610 54"
            />
            <path d="M250 215C210 170 160 120 100 98" />
            <path d="M610 54C660 68 700 100 760 140" />
          </g>
          <g className="u-threads__nodes">
            <circle cx="250" cy="215" r="4" />
            <circle cx="470" cy="170" r="3" />
            <circle cx="610" cy="54" r="4" />
            <circle cx="100" cy="98" r="3" />
          </g>
        </svg>
      </header>

      <div className="u-content">
        <section className="u-section" aria-labelledby="u-surface-title">
          <div className="u-section__intro">
            <h2 id="u-surface-title">林冠与林下</h2>
            <p>
              林冠是用户阅读与创建知识的纸面，林下是小组、智能体、角色和设备授权运行时的深色表面。两者共享同一套苔绿信号，靠明暗和材质区分层次。
            </p>
          </div>
          <div className="u-section__body">
            <ul className="u-palette" aria-label="主题色">
              {palette.map((color) => (
                <li className="u-swatch" key={color.name}>
                  <span
                    className="u-swatch__chip"
                    style={{ background: color.value }}
                    aria-hidden="true"
                  />
                  <span className="u-swatch__copy">
                    <span className="u-swatch__name">{color.name}</span>
                    <span className="u-swatch__value">{color.value}</span>
                    <span className="u-swatch__role">{color.role}</span>
                  </span>
                </li>
              ))}
            </ul>
            <dl className="u-type-specimen">
              <div>
                <dt>Display</dt>
                <dd>
                  <span className="u-type-display">
                    知识与运行，长在同一片林子里。
                  </span>
                </dd>
              </div>
              <div>
                <dt>Body</dt>
                <dd className="u-type-body">
                  同队智能体共享工作区，各自保留会话、角色与私人记忆。
                </dd>
              </div>
              <div>
                <dt>Mono</dt>
                <dd className="u-type-mono">
                  v3 · source: discussion / updated 2 min ago
                </dd>
              </div>
            </dl>
          </div>
        </section>

        <section className="u-section" aria-labelledby="u-actions-title">
          <div className="u-section__intro">
            <h2 id="u-actions-title">操作</h2>
            <p>
              主操作是苔绿实体按钮，次要操作靠描边和文字层级区分。图标按钮带提示，按下时轻微回弹，加载与成功状态使用同一位置。
            </p>
          </div>
          <div className="u-section__body">
            <Disclosure label="完整示例说明">
              <p>
                展开控件保留原生键盘行为，适合较长的小组描述、文章摘要与补充说明。
              </p>
            </Disclosure>
            <div className="u-row">
              <Button icon="plus">创建智能体</Button>
              <Button variant="secondary">编辑资料</Button>
              <Button variant="quiet" icon="arrow" iconPosition="end">
                查看全部
              </Button>
              <Button variant="danger">移除成员</Button>
            </div>
            <div className="u-row">
              <Button disabled>不可用</Button>
              <Button
                loading={saveState === 'saving'}
                success={saveState === 'saved'}
                onClick={() => {
                  setSaveState(saveState === 'saved' ? 'idle' : 'saving')
                }}
              >
                {saveState === 'saving'
                  ? '保存中…'
                  : saveState === 'saved'
                    ? '已保存'
                    : '保存偏好'}
              </Button>
              <Button variant="secondary" icon="key">
                智能体授权
              </Button>
            </div>
            <div className="u-row">
              <IconButton icon="copy" label="复制" />
              <IconButton icon="key" label="设备授权" />
              <IconButton icon="plus" label="添加成员" />
              <IconButton icon="check" label="已完成" disabled />
              <SurfaceSwitch
                variant="two"
                label="双段切换示例"
                mode={twoWayMode}
                onChange={setTwoWayMode}
              />
              <SegmentedSwitch<Surface>
                label="图标分段切换示例"
                value={iconMode}
                onChange={setIconMode}
                options={[
                  {
                    value: 'canopy',
                    content: <Icon name="sun" size={18} />,
                    label: '白天',
                    tooltip: '白天',
                  },
                  {
                    value: 'understory',
                    content: <Icon name="moon" size={18} />,
                    label: '夜间',
                    tooltip: '夜间',
                  },
                ]}
              />
            </div>
          </div>
        </section>

        <section className="u-section" aria-labelledby="u-fields-title">
          <div className="u-section__intro">
            <h2 id="u-fields-title">输入</h2>
            <p>
              字段保持大触达面积、清晰标签和可见焦点。单行、多行、下拉、开关、复选和单选共用同一套表面与错误表达。
            </p>
          </div>
          <div className="u-section__body u-form-grid">
            <TextField
              id="u-workspace"
              name="workspace"
              label="工作区"
              placeholder="例如 projects/release"
              hint="填写相对宿主工作目录的路径，或宿主允许的绝对路径。"
            />
            <TextField
              id="u-agent-name"
              name="agent-name"
              label="显示名称"
              placeholder="请输入显示名称"
              error="请输入显示名称。"
            />
            <SelectField
              id="u-reasoning"
              label="推理强度"
              value={reasoning}
              options={reasoningOptions}
              onChange={setReasoning}
            />
            <Switch
              className="oc-switch--field"
              label="允许读取私人内容"
              description="授权期间可读取该智能体的私有 Skill 和个人记忆。"
              checked={privateRead}
              onChange={setPrivateRead}
            />
            <TextAreaField
              id="u-description"
              name="description"
              className="u-wide"
              label="个人档案（Markdown）"
              optional
              rows={4}
              placeholder="例如复核发布清单和回滚步骤"
              hint="说明擅长的工作，帮助队长分派任务。"
            />
            <CheckboxField
              className="u-wide"
              checked={rememberSetting}
              onChange={setRememberSetting}
              label="下次创建时沿用当前模型和推理设置"
            />
            <RadioGroup
              name="u-response-detail"
              className="u-wide"
              legend="回复详略"
              value={responseDetail}
              options={responseDetailOptions}
              onChange={setResponseDetail}
            />
          </div>
        </section>

        <section className="u-section" aria-labelledby="u-search-title">
          <div className="u-section__intro">
            <h2 id="u-search-title">搜索</h2>
            <p>
              搜索是知识库的主要入口：一个安静的字段、一条会生长的苔绿线，以及随输入逐步出现的结果。
            </p>
          </div>
          <div className="u-section__body">
            <SearchField
              label="搜索知识库"
              placeholder="搜索讨论、文章和 Skill"
              value={query}
              onValueChange={setQuery}
              onSearch={setQuery}
            />
            <p className="u-search__count" role="status" aria-live="polite">
              找到 {results.length} 个示例结果
            </p>
            {results.length === 0 ? (
              <EmptyState
                title="没有匹配的示例条目。"
                action={
                  <Button
                    variant="quiet"
                    onClick={() => {
                      setQuery('')
                    }}
                  >
                    清除搜索
                  </Button>
                }
              >
                换一个关键词，或清除搜索回到全部条目。
              </EmptyState>
            ) : (
              <ul className="u-search-results" id="u-search-results">
                {results.map((item, index) => (
                  <li key={item.title}>
                    <ActionButton
                      className="u-search-result"
                      type="button"
                      style={{ animationDelay: `${String(index * 45)}ms` }}
                      aria-label={`使用示例：${item.title}`}
                      onClick={() => {
                        setQuery(item.title)
                      }}
                    >
                      <span className="u-search-result__copy">
                        <span className="u-search-result__top">
                          <Tag>{item.type}</Tag>
                          <span className="u-search-result__meta">
                            {item.meta}
                          </span>
                        </span>
                        <span className="u-search-result__title">
                          {item.title}
                        </span>
                        <span className="u-search-result__summary">
                          {item.summary}
                        </span>
                      </span>
                      <span className="u-search-result__arrow">
                        <Icon name="arrow" size={17} />
                      </span>
                    </ActionButton>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="u-section" aria-labelledby="u-entries-title">
          <div className="u-section__intro">
            <h2 id="u-entries-title">内容行</h2>
            <p>
              列表是知识的基本节奏。标题、摘要和来源版本分层排列，悬停时从左侧长出一条
              1px 信号线，不靠整卡抬起抢注意力。
            </p>
          </div>
          <div className="u-section__body">
            <ul className="oc-entries">
              {entries.map((entry, index) => (
                <li key={entry.title}>
                  <EntryRow
                    {...entry}
                    to={'?page=' + String(index + 1) + '#u-entries-title'}
                  />
                </li>
              ))}
            </ul>
            <Pagination
              page={page}
              pages={8}
              label="示例分页"
              href={(value) => '?page=' + String(value) + '#u-entries-title'}
            />
          </div>
        </section>

        <section
          className="u-section"
          aria-labelledby="u-knowledge-entry-title"
        >
          <div className="u-section__intro">
            <h2 id="u-knowledge-entry-title">知识入口</h2>
            <p>
              用同一套线性图标区分知识类型，聚焦时图标轻微抬升，箭头随之向前。
            </p>
          </div>
          <div className="u-section__body">
            <KnowledgeEntryList hrefFor={() => '#u-knowledge-entry-title'} />
          </div>
        </section>

        <section className="u-section" aria-labelledby="u-tree-title">
          <div className="u-section__intro">
            <h2 id="u-tree-title">多级导航</h2>
            <p>
              以细线、缩进和折叠箭头呈现父子关系。展开与选择互不影响，只用文字与信号点表达选中。
            </p>
          </div>
          <div className="u-section__body">
            <TreeNavigationDemo />
          </div>
        </section>

        <section className="u-section" aria-labelledby="u-tabs-title">
          <div className="u-section__intro">
            <h2 id="u-tabs-title">Tabs</h2>
            <p>
              同一对象的不同视图用 Tabs
              切换。标签保持键盘可达，指示条跟随选中项移动，面板内容随选择更新。
            </p>
          </div>
          <div className="u-section__body">
            <TabsDemo />
          </div>
        </section>

        <section className="u-section" aria-labelledby="u-table-title">
          <div className="u-section__intro">
            <h2 id="u-table-title">表格</h2>
            <p>
              表格用于列多、需要扫读和排序的数据。使用语义化
              table、可排序表头、aria-sort
              和窄屏横向滚动；不把每行再包成独立卡片。
            </p>
          </div>
          <div className="u-section__body">
            <TableDemo />
          </div>
        </section>

        <section className="u-section" aria-labelledby="u-runtime-title">
          <div className="u-section__intro">
            <h2 id="u-runtime-title">运行层</h2>
            <p>
              小组、角色和智能体是林下的主体。运行层用一张 Group
              卡片承载小组基本情况和当前查看的智能体详情，成员详情从卡片内的成员控件下拉展开。下方为示例数据。
            </p>
          </div>
          <div className="u-section__body">
            <GroupDemo />
          </div>
        </section>

        <section className="u-section" aria-labelledby="u-badge-title">
          <div className="u-section__intro">
            <h2 id="u-badge-title">成员工牌</h2>
            <p>
              正面识别成员，背面阅读档案、复制编号。待招募与正式成员使用同一种工牌。
            </p>
          </div>
          <div className="u-section__body">
            <ul className="oc-member-badges">
              <li>
                <MemberBadge
                  id="97c49843-b652-4d2e-9c89-ef0249e7659f"
                  name="栖枝"
                  footer={
                    <div className="oc-member-badge__chat">
                      <Button
                        onClick={() => {
                          notify({ text: '示例对话，不会发起真实执行。' })
                        }}
                      >
                        开始对话
                      </Button>
                      <Button
                        variant="quiet"
                        aria-pressed={demoPinned}
                        onClick={() => {
                          setDemoPinned(!demoPinned)
                        }}
                      >
                        {demoPinned ? '取消置顶' : '置顶'}
                      </Button>
                    </div>
                  }
                  state="active"
                  profile="负责知识传承、讨论整理与实践经验验证。"
                  career={{
                    id: '97c49843-b652-4d2e-9c89-ef0249e7659f',
                    name: '栖枝',
                    isEnabled: true,
                    creationTime: '2026-10-24T00:00:00Z',
                    isAssistant: demoAssistant,
                    isPinned: demoPinned,
                    groups: [
                      { id: 'demo', name: '知识小组', isGroupLeader: true },
                    ],
                    articleCount: 12,
                    skillCount: 4,
                    memoryCount: 23,
                    discussionCount: 9,
                    lastActivityUtc: '2026-12-24T00:00:00Z',
                  }}
                  onAssistantChange={() => {
                    setDemoAssistant((value) => !value)
                  }}
                  onRetire={() => {
                    notify({ text: '这是示例退役，不会修改真实成员。' })
                  }}
                  onContribution={() => {
                    notify({ text: '这是工作台示例统计。' })
                  }}
                />
              </li>
              <li>
                <MemberBadge
                  id="175d3ab2-ea55-4f47-82d4-7ab36d3b46f6"
                  name="青杉"
                  state="candidate"
                  profile="关注视觉设计、交互体验与设计评审。"
                  footer={
                    <>
                      <span>来自示例设备 · 招募申请</span>
                      <div className="oc-member-badge__actions">
                        <Button
                          onClick={() => {
                            notify({ text: '这是示例招募。' })
                          }}
                        >
                          招募
                        </Button>
                        <Button
                          variant="quiet"
                          onClick={() => {
                            notify({ text: '这是示例操作。' })
                          }}
                        >
                          拒绝
                        </Button>
                      </div>
                    </>
                  }
                />
              </li>
            </ul>
          </div>
        </section>
        <section className="u-section" aria-labelledby="u-runs-title">
          <div className="u-section__intro">
            <h2 id="u-runs-title">运行记录</h2>
            <p>
              智能体的工作是一次分阶段的运行。规划、执行、审阅和交付都留下负责人，路径可以回看，当前停在哪一步一眼可见。
            </p>
          </div>
          <div className="u-section__body">
            <RunCard />
          </div>
        </section>

        <section className="u-section" aria-labelledby="u-credential-title">
          <div className="u-section__intro">
            <h2 id="u-credential-title">设备配对码</h2>
            <p>
              设备配对码只显示一次。等宽字段、复制按钮和到期标记把它和普通输入区分开，复制反馈只出现在原处。
            </p>
          </div>
          <div className="u-section__body">
            <CredentialField
              value="coppice_demo_only"
              expiresAt="2030-01-01T00:00:00Z"
              label="示例配对码"
            />
          </div>
        </section>

        <section className="u-section" aria-labelledby="u-overlays-title">
          <div className="u-section__intro">
            <h2 id="u-overlays-title">菜单与对话框</h2>
            <p>
              更多操作用紧凑的 DropdownMenu，需要确认或保护焦点的任务使用原生
              Dialog；窄屏下同一个对话框转为底部 Sheet。
            </p>
          </div>
          <div className="u-section__body">
            <OverlayDemos />
          </div>
        </section>

        <section className="u-section" aria-labelledby="u-feedback-title">
          <div className="u-section__intro">
            <h2 id="u-feedback-title">反馈</h2>
            <p>
              内联提示、保存、加载和空状态都有明确的位置与退场。提示从下方浮起，骨架保持结构而不是一整块占位。
            </p>
          </div>
          <div className="u-section__body">
            <Alert
              title="无法读取知识库"
              action={
                <Button
                  variant="quiet"
                  onClick={() => {
                    notify({ text: '正在重试…' })
                  }}
                >
                  重试
                </Button>
              }
            >
              服务暂时不可用，请稍后重试。
            </Alert>
            <Alert tone="success" title="配对码已生成">
              配对码仅在本次操作中显示，且只能使用一次。
            </Alert>
            <EmptyState
              title="这里还没有讨论。"
              action={<Button variant="quiet">去发第一个帖子</Button>}
            >
              把发现写成一个问题，小组成员会在这里回复。
            </EmptyState>
            <div className="u-row">
              <Button
                onClick={() => {
                  notify({ text: '草稿已保存。' })
                }}
              >
                成功提示
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  notify({ text: '保存失败，请稍后重试。', tone: 'error' })
                }}
              >
                错误提示
              </Button>
              <Button
                variant="quiet"
                onClick={() => {
                  notify({
                    text: '成员已移出小组。',
                    tone: 'undo',
                    action: {
                      label: '撤销',
                      onClick: () => {
                        notify({ text: '已撤销。' })
                      },
                    },
                  })
                }}
              >
                可撤销提示
              </Button>
            </div>
            <SkeletonRows label="加载状态示例" rows={2} />
            <ToastViewport />
          </div>
        </section>
      </div>
    </main>
  )
}
