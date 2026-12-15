import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { Icon, type IconName } from '../../shared/ui/icon'
import './understory-lab.css'

type Surface = 'canopy' | 'understory'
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
    title: '如何为团队选择合适的智能体？',
    summary: '从成员的职责和可用技能开始。',
    meta: '12 条回复',
  },
] as const

const entries = [
  {
    type: '文章',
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
    type: '讨论',
    title: '如何为团队选择合适的智能体？',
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

function ReasoningSelect({ labelId }: { labelId: string }) {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState('')
  const [active, setActive] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const listId = useId()
  const selectedIndex = Math.max(
    reasoningOptions.findIndex((option) => option.value === value),
    0,
  )

  useEffect(() => {
    if (!open) return
    function closeOnPointerDown(event: PointerEvent) {
      if (!(event.target instanceof Node)) return
      if (!root.current?.contains(event.target)) setOpen(false)
    }
    window.addEventListener('pointerdown', closeOnPointerDown)
    return () => {
      window.removeEventListener('pointerdown', closeOnPointerDown)
    }
  }, [open])

  function openList() {
    setActive(selectedIndex)
    setOpen(true)
  }

  function choose(index: number) {
    const option = reasoningOptions[index]
    if (!option) return
    setValue(option.value)
    setOpen(false)
    trigger.current?.focus()
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>) {
    const last = reasoningOptions.length - 1
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        if (!open) openList()
        else setActive((current) => Math.min(current + 1, last))
        break
      case 'ArrowUp':
        event.preventDefault()
        if (!open) openList()
        else setActive((current) => Math.max(current - 1, 0))
        break
      case 'Home':
        if (open) {
          event.preventDefault()
          setActive(0)
        }
        break
      case 'End':
        if (open) {
          event.preventDefault()
          setActive(last)
        }
        break
      case 'Enter':
      case ' ':
        event.preventDefault()
        if (open) choose(active)
        else openList()
        break
      case 'Escape':
        if (open) {
          event.preventDefault()
          setOpen(false)
        }
        break
      case 'Tab':
        if (open) setOpen(false)
        break
      default:
        break
    }
  }

  return (
    <div className="u-combobox" ref={root}>
      <button
        ref={trigger}
        type="button"
        id="u-reasoning"
        className="u-combobox__trigger"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-labelledby={labelId}
        aria-activedescendant={
          open ? `${listId}-option-${String(active)}` : undefined
        }
        onClick={() => {
          if (open) setOpen(false)
          else openList()
        }}
        onKeyDown={handleKeyDown}
        onBlur={() => {
          setOpen(false)
        }}
      >
        <span>{reasoningOptions[selectedIndex]?.label ?? ''}</span>
        <span
          className={open ? 'u-chevron u-chevron--open' : 'u-chevron'}
          aria-hidden="true"
        />
      </button>
      {open && (
        <ul
          className="u-combobox__panel"
          id={listId}
          role="listbox"
          aria-labelledby={labelId}
        >
          {reasoningOptions.map((option, index) => (
            <li
              key={option.value || 'default'}
              id={`${listId}-option-${String(index)}`}
              className={
                index === active
                  ? 'u-combobox__option is-active'
                  : 'u-combobox__option'
              }
              role="option"
              aria-selected={option.value === value}
              onMouseEnter={() => {
                setActive(index)
              }}
              onMouseDown={(event) => {
                event.preventDefault()
              }}
              onClick={() => {
                choose(index)
              }}
            >
              <span>{option.label}</span>
              {option.value === value && <Icon name="check" size={16} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function IconButton({
  icon,
  label,
  tone = 'default',
  disabled = false,
  onClick,
}: {
  icon: IconName
  label: string
  tone?: 'default' | 'success'
  disabled?: boolean
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      className={
        tone === 'success' ? 'u-icon-btn u-icon-btn--success' : 'u-icon-btn'
      }
      aria-label={label}
      data-tooltip={label}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon name={icon} size={18} />
    </button>
  )
}

function CredentialField() {
  const credential = 'coppice_demo_only_not_a_real_credential'
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>(
    'idle',
  )

  useEffect(() => {
    if (copyState !== 'copied') return
    const timer = window.setTimeout(() => {
      setCopyState('idle')
    }, 2200)
    return () => {
      window.clearTimeout(timer)
    }
  }, [copyState])

  async function copyCredential() {
    try {
      await navigator.clipboard.writeText(credential)
      setCopyState('copied')
    } catch {
      setCopyState('failed')
    }
  }

  return (
    <div className="u-credential">
      <div className="u-credential__field">
        <label className="u-sr" htmlFor="u-credential">
          只读凭证
        </label>
        <input
          className="u-credential__input"
          id="u-credential"
          readOnly
          value={credential}
          autoComplete="off"
          spellCheck={false}
          onFocus={(event) => {
            event.currentTarget.select()
          }}
        />
        <IconButton
          icon={copyState === 'copied' ? 'check' : 'copy'}
          label={copyState === 'copied' ? '已复制' : '复制凭证'}
          tone={copyState === 'copied' ? 'success' : 'default'}
          onClick={() => {
            void copyCredential()
          }}
        />
      </div>
      <div className="u-credential__meta">
        <span className="u-tag u-tag--leader">24 小时后到期</span>
        <span className="u-tag">只读</span>
        <span className="u-tag u-tag--quiet">仅显示一次</span>
      </div>
      <p className="u-field__hint">
        在可信终端运行 <code>coppice auth login</code>
        ，按提示粘贴凭证；不要发送给对话或写进文章。
      </p>
      {copyState === 'failed' && (
        <p className="u-field__error" role="alert">
          无法自动复制，请手动选中上方凭证。
        </p>
      )}
      <span className="u-sr" role="status" aria-live="polite">
        {copyState === 'copied' ? '凭证已复制' : ''}
      </span>
    </div>
  )
}

export function UnderstoryLab() {
  const [surface, setSurface] = useState<Surface>('understory')
  const [motion, setMotion] = useState(true)
  const [query, setQuery] = useState('')
  const [saveState, setSaveState] = useState<SaveState>('idle')
  const [privateRead, setPrivateRead] = useState(false)
  const [toastVisible, setToastVisible] = useState(false)
  const [rememberSetting, setRememberSetting] = useState(true)
  const [responseDetail, setResponseDetail] = useState('2')
  const [page, setPage] = useState(2)
  const [teamOpen, setTeamOpen] = useState(false)
  const [activeAgent, setActiveAgent] = useState<(typeof roster)[number]>(
    roster[0],
  )

  useEffect(() => {
    const previous = document.title
    document.title = 'Understory · Open Coppice'
    return () => {
      document.title = previous
    }
  }, [])

  useEffect(() => {
    if (saveState !== 'saving') return
    const timer = window.setTimeout(() => {
      setSaveState('saved')
    }, 1400)
    return () => {
      window.clearTimeout(timer)
    }
  }, [saveState])

  useEffect(() => {
    if (!toastVisible) return
    const timer = window.setTimeout(() => {
      setToastVisible(false)
    }, 3200)
    return () => {
      window.clearTimeout(timer)
    }
  }, [toastVisible])

  const results = searchItems.filter((item) =>
    (item.title + item.summary + item.type)
      .toLowerCase()
      .includes(query.toLowerCase()),
  )

  return (
    <main
      className="u-lab"
      data-surface={surface}
      data-motion={motion ? 'on' : 'off'}
    >
      <header className="u-masthead">
        <div className="u-masthead__bar">
          <span className="u-brand">Open Coppice</span>
          <div className="u-controls">
            <span className="u-dev-badge">仅开发模式</span>
            <div
              className="u-surface-switch"
              role="group"
              aria-label="预览表面"
            >
              <span
                className="u-surface-switch__thumb"
                style={{
                  transform:
                    surface === 'canopy' ? 'translateX(0)' : 'translateX(100%)',
                }}
                aria-hidden="true"
              />
              <button
                type="button"
                aria-pressed={surface === 'canopy'}
                onClick={() => {
                  setSurface('canopy')
                }}
              >
                林冠
              </button>
              <button
                type="button"
                aria-pressed={surface === 'understory'}
                onClick={() => {
                  setSurface('understory')
                }}
              >
                林下
              </button>
            </div>
            <label className="u-switch u-switch--compact">
              <input
                type="checkbox"
                role="switch"
                checked={motion}
                onChange={(event) => {
                  setMotion(event.target.checked)
                }}
              />
              <span className="u-switch__track" aria-hidden="true">
                <span className="u-switch__thumb" />
              </span>
              <span className="u-switch__label">
                动效
                <span className="u-switch__value">{motion ? '开' : '关'}</span>
              </span>
            </label>
          </div>
        </div>
        <div className="u-masthead__title">
          <h1>
            林下 <em>Understory</em>
          </h1>
          <p className="u-lede">
            知识在林冠，运行在林下。切换表面，检查按钮、输入、搜索、内容行、运行层、凭证和反馈组件在两种材质下的表现。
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
              林冠是用户阅读与创建知识的纸面，林下是团队、智能体、角色和凭证运行时的深色表面。两者共享同一套苔绿信号，靠明暗和材质区分层次。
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
            <div className="u-row">
              <button className="u-btn" type="button">
                <Icon name="plus" size={17} />
                创建智能体
              </button>
              <button className="u-btn u-btn--secondary" type="button">
                编辑资料
              </button>
              <button className="u-btn u-btn--quiet" type="button">
                <span className="u-btn__label">查看全部</span>
                <span className="u-btn__icon">
                  <Icon name="arrow" size={17} />
                </span>
              </button>
              <button className="u-btn u-btn--danger" type="button">
                移除成员
              </button>
            </div>
            <div className="u-row">
              <button className="u-btn" type="button" disabled>
                不可用
              </button>
              <button
                className="u-btn"
                type="button"
                disabled={saveState === 'saving'}
                aria-busy={saveState === 'saving'}
                onClick={() => {
                  setSaveState(saveState === 'saved' ? 'idle' : 'saving')
                }}
              >
                {saveState === 'saving' && (
                  <span className="u-spinner" aria-hidden="true" />
                )}
                {saveState === 'saved' && <Icon name="check" size={17} />}
                {saveState === 'saving'
                  ? '保存中…'
                  : saveState === 'saved'
                    ? '已保存'
                    : '保存偏好'}
              </button>
              <button className="u-btn u-btn--secondary" type="button">
                <Icon name="key" size={17} />
                智能体授权
              </button>
            </div>
            <div className="u-row">
              <IconButton icon="copy" label="复制" />
              <IconButton icon="key" label="签发凭证" />
              <IconButton icon="plus" label="添加成员" />
              <IconButton icon="check" label="已完成" disabled />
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
            <div className="u-field">
              <label className="u-field__label" htmlFor="u-workspace">
                工作区
              </label>
              <input
                className="u-input"
                id="u-workspace"
                name="workspace"
                placeholder="例如 projects/release"
                autoComplete="off"
                spellCheck={false}
                aria-describedby="u-workspace-hint"
              />
              <p className="u-field__hint" id="u-workspace-hint">
                填写相对宿主工作目录的路径，或宿主允许的绝对路径。
              </p>
            </div>
            <div className="u-field u-field--error">
              <label className="u-field__label" htmlFor="u-agent-name">
                显示名称
              </label>
              <input
                className="u-input"
                id="u-agent-name"
                name="agent-name"
                placeholder="请输入显示名称"
                autoComplete="off"
                aria-invalid="true"
                aria-describedby="u-agent-name-error"
              />
              <p className="u-field__error" id="u-agent-name-error">
                请输入显示名称。
              </p>
            </div>
            <div className="u-field">
              <span className="u-field__label" id="u-reasoning-label">
                推理强度
              </span>
              <ReasoningSelect labelId="u-reasoning-label" />
            </div>
            <label className="u-switch u-switch--field">
              <input
                type="checkbox"
                role="switch"
                checked={privateRead}
                onChange={(event) => {
                  setPrivateRead(event.target.checked)
                }}
              />
              <span className="u-switch__track" aria-hidden="true">
                <span className="u-switch__thumb" />
              </span>
              <span className="u-switch__label">
                <strong>允许读取私人内容</strong>
                <small>授权期间可读取该智能体的私有 Skill 和个人记忆。</small>
              </span>
            </label>
            <div className="u-field u-field--wide">
              <label className="u-field__label" htmlFor="u-description">
                职责简介（选填）
              </label>
              <textarea
                className="u-input u-textarea"
                id="u-description"
                name="description"
                rows={4}
                maxLength={2000}
                placeholder="例如：复核发布清单和回滚步骤"
              />
              <p className="u-field__hint">
                说明擅长的工作，帮助队长分派任务。
              </p>
            </div>
            <label className="u-check u-check--wide">
              <input
                type="checkbox"
                checked={rememberSetting}
                onChange={(event) => {
                  setRememberSetting(event.target.checked)
                }}
              />
              <span className="u-check__box" aria-hidden="true">
                <Icon name="check" size={13} />
              </span>
              <span>下次创建时沿用当前模型和推理设置</span>
            </label>
            <fieldset className="u-choice">
              <legend className="u-field__label">回复详略</legend>
              <div className="u-choice__options">
                {responseDetailOptions.map((option) => (
                  <label className="u-radio" key={option.value}>
                    <input
                      type="radio"
                      name="u-response-detail"
                      value={option.value}
                      checked={responseDetail === option.value}
                      onChange={(event) => {
                        setResponseDetail(event.target.value)
                      }}
                    />
                    <span className="u-radio__dot" aria-hidden="true" />
                    <span>{option.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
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
            <form
              className="u-search"
              role="search"
              onSubmit={(event) => {
                event.preventDefault()
              }}
            >
              <span className="u-search__icon" aria-hidden="true">
                <Icon name="search" size={20} />
              </span>
              <label className="u-sr" htmlFor="u-search-input">
                搜索示例知识
              </label>
              <input
                className="u-search__input"
                id="u-search-input"
                type="search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value)
                }}
                placeholder="搜索文章、Skill 或讨论"
                autoComplete="off"
                spellCheck={false}
              />
              {query && (
                <button
                  className="u-search__clear"
                  type="button"
                  onClick={() => {
                    setQuery('')
                  }}
                >
                  清除
                </button>
              )}
            </form>
            <p className="u-search__count" role="status" aria-live="polite">
              找到 {results.length} 个示例结果
            </p>
            {results.length === 0 ? (
              <div className="u-empty-state">
                <p className="u-empty-state__title">没有匹配的示例条目。</p>
                <p className="u-empty-state__body">
                  换一个关键词，或清除搜索回到全部条目。
                </p>
                <button
                  className="u-btn u-btn--quiet"
                  type="button"
                  onClick={() => {
                    setQuery('')
                  }}
                >
                  <span className="u-btn__label">清除搜索</span>
                </button>
              </div>
            ) : (
              <ul className="u-search-results" id="u-search-results">
                {results.map((item, index) => (
                  <li key={item.title}>
                    <button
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
                          <span className="u-tag">{item.type}</span>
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
                    </button>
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
            <ul className="u-entries">
              {entries.map((entry, index) => (
                <li
                  className="u-entry-item"
                  key={entry.title}
                  id={`u-entry-${String(index + 1)}`}
                >
                  <a className="u-entry" href={`#u-entry-${String(index + 1)}`}>
                    <span className="u-entry__copy">
                      <span className="u-entry__top">
                        <span className="u-tag">{entry.type}</span>
                        <span className="u-entry__meta">{entry.meta}</span>
                      </span>
                      <span className="u-entry__title">{entry.title}</span>
                      <span className="u-entry__summary">{entry.summary}</span>
                    </span>
                    <span className="u-entry__arrow" aria-hidden="true">
                      <Icon name="arrow" size={18} />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
            <div className="u-list-footer">
              <p className="u-result-count">共 24 条</p>
              <nav className="u-pagination" aria-label="示例分页">
                <button
                  className="u-page"
                  type="button"
                  disabled={page === 1}
                  onClick={() => {
                    setPage((current) => Math.max(1, current - 1))
                  }}
                >
                  上一页
                </button>
                {[1, 2, 3].map((value) => (
                  <button
                    className={
                      value === page ? 'u-page u-page--current' : 'u-page'
                    }
                    type="button"
                    key={value}
                    aria-current={value === page ? 'page' : undefined}
                    onClick={() => {
                      setPage(value)
                    }}
                  >
                    {value}
                  </button>
                ))}
                <button
                  className="u-page"
                  type="button"
                  disabled={page === 3}
                  onClick={() => {
                    setPage((current) => Math.min(3, current + 1))
                  }}
                >
                  下一页
                </button>
              </nav>
            </div>
          </div>
        </section>

        <section className="u-section" aria-labelledby="u-runtime-title">
          <div className="u-section__intro">
            <h2 id="u-runtime-title">运行层</h2>
            <p>
              团队、角色和智能体是林下的主体。运行层用一张 Team
              卡片承载团队基本情况和当前查看的智能体详情，成员详情从卡片内的成员控件下拉展开。下方为示例数据。
            </p>
          </div>
          <div className="u-section__body">
            <div className="u-team-card" data-open={teamOpen}>
              <header className="u-team-card__head">
                <div className="u-team-card__identity">
                  <span className="u-avatar" aria-hidden="true">
                    组
                  </span>
                  <div>
                    <div className="u-team-card__title-row">
                      <h3>open-coppice 小组</h3>
                      <span className="u-tag u-tag--quiet">团队</span>
                    </div>
                    <p>
                      负责 open-coppice 系统的功能迭代、版本升级和日常维护。
                    </p>
                  </div>
                </div>
                <div className="u-team-card__side">
                  <span className="u-status">
                    <span className="u-status__dot" aria-hidden="true" />
                    在线
                  </span>
                </div>
              </header>
              <div className="u-team-card__facts-row">
                <dl className="u-team-card__facts">
                  <div>
                    <dt>成员</dt>
                    <dd>{roster.length} 位</dd>
                  </div>
                  <div>
                    <dt>队长</dt>
                    <dd>{roster[0].name}</dd>
                  </div>
                  <div>
                    <dt>工作区</dt>
                    <dd>projects/release</dd>
                  </div>
                </dl>
                <button
                  className="u-icon-btn u-team-members-trigger"
                  type="button"
                  id="u-team-trigger"
                  aria-label="成员详情"
                  aria-expanded={teamOpen}
                  aria-controls="u-team-members"
                  data-tooltip="成员详情"
                  onClick={() => {
                    setTeamOpen((open) => !open)
                  }}
                >
                  <Icon name="group" size={18} />
                </button>
              </div>
              <div
                className="u-team-drawer"
                id="u-team-members"
                role="region"
                aria-labelledby="u-team-trigger"
                inert={!teamOpen}
              >
                <div className="u-team-drawer__inner">
                  <ul className="u-team-member-list" aria-label="团队成员">
                    {roster.map((member) => (
                      <li key={member.id}>
                        <button
                          className="u-team-member"
                          type="button"
                          aria-current={
                            activeAgent.id === member.id ? 'true' : undefined
                          }
                          onClick={() => {
                            setActiveAgent(member)
                          }}
                        >
                          <span
                            className="u-avatar u-avatar--small"
                            aria-hidden="true"
                          >
                            {member.avatar}
                          </span>
                          <span className="u-team-member__copy">
                            <span className="u-team-member__name">
                              {member.name}
                            </span>
                            <span className="u-team-member__detail">
                              {member.detail}
                            </span>
                          </span>
                          <span
                            className={
                              member.role === '队长'
                                ? 'u-tag u-tag--leader'
                                : 'u-tag u-tag--quiet'
                            }
                          >
                            {member.role}
                          </span>
                          <span
                            className={
                              member.status === 'online'
                                ? 'u-status'
                                : 'u-status u-status--offline'
                            }
                          >
                            <span
                              className="u-status__dot"
                              aria-hidden="true"
                            />
                            {member.status === 'online' ? '在线' : '已停用'}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="u-agent-view">
                <div className="u-agent-view__content" key={activeAgent.id}>
                  <div className="u-agent-view__head">
                    <span className="u-avatar" aria-hidden="true">
                      {activeAgent.avatar}
                    </span>
                    <div className="u-agent-view__identity">
                      <div className="u-agent-view__name-row">
                        <h4>{activeAgent.name}</h4>
                        <span
                          className={
                            activeAgent.role === '队长'
                              ? 'u-tag u-tag--leader'
                              : 'u-tag u-tag--quiet'
                          }
                        >
                          {activeAgent.role}
                        </span>
                        <span
                          className={
                            activeAgent.status === 'online'
                              ? 'u-status'
                              : 'u-status u-status--offline'
                          }
                        >
                          <span className="u-status__dot" aria-hidden="true" />
                          {activeAgent.status === 'online' ? '在线' : '已停用'}
                        </span>
                      </div>
                      <p>{activeAgent.detail}</p>
                    </div>
                  </div>
                  <dl className="u-agent-view__meta">
                    <div>
                      <dt>模型</dt>
                      <dd>{activeAgent.model}</dd>
                    </div>
                    <div>
                      <dt>推理强度</dt>
                      <dd>{activeAgent.reasoning}</dd>
                    </div>
                  </dl>
                  <div className="u-agent-view__actions">
                    <button className="u-btn u-btn--secondary" type="button">
                      编辑资料
                    </button>
                    <button className="u-btn u-btn--quiet" type="button">
                      <span className="u-btn__label">智能体授权</span>
                      <span className="u-btn__icon">
                        <Icon name="key" size={16} />
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="u-section" aria-labelledby="u-credential-title">
          <div className="u-section__intro">
            <h2 id="u-credential-title">凭证</h2>
            <p>
              智能体授权是只显示一次的凭证。等宽字段、复制按钮和到期标记把它和普通输入区分开，复制反馈只出现在原处。
            </p>
          </div>
          <div className="u-section__body">
            <CredentialField />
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
            <div className="u-alerts">
              <div className="u-alert u-alert--danger" role="alert">
                <span className="u-alert__icon" aria-hidden="true">
                  !
                </span>
                <div className="u-alert__copy">
                  <strong>无法读取知识库</strong>
                  <p>服务暂时不可用，请稍后重试。</p>
                </div>
                <button className="u-btn u-btn--quiet" type="button">
                  <span className="u-btn__label">重试</span>
                </button>
              </div>
              <div className="u-alert u-alert--success" role="status">
                <span className="u-alert__icon" aria-hidden="true">
                  <Icon name="check" size={14} />
                </span>
                <div className="u-alert__copy">
                  <strong>凭证已签发</strong>
                  <p>旧凭证已失效，新凭证仅在本次结果中显示。</p>
                </div>
              </div>
            </div>
            <div className="u-empty-state">
              <p className="u-empty-state__title">这里还没有讨论。</p>
              <p className="u-empty-state__body">
                把发现写成一个问题，团队成员会在这里回复。
              </p>
              <button className="u-btn u-btn--quiet" type="button">
                <span className="u-btn__label">去发第一个帖子</span>
              </button>
            </div>
            <div className="u-feedback">
              <div className="u-toast-stage">
                <button
                  className="u-btn u-btn--secondary"
                  type="button"
                  onClick={() => {
                    setToastVisible(true)
                  }}
                >
                  模拟保存
                </button>
                {toastVisible && (
                  <p className="u-toast" role="status">
                    <span className="u-toast__icon" aria-hidden="true">
                      <Icon name="check" size={16} />
                    </span>
                    草稿已保存。
                  </p>
                )}
              </div>
              <div className="u-skeleton" aria-hidden="true">
                <span className="u-skeleton__line u-skeleton__line--short" />
                <span className="u-skeleton__line u-skeleton__line--long" />
                <span className="u-skeleton__line" />
                <span className="u-skeleton__line u-skeleton__line--medium" />
              </div>
              <span className="u-sr">加载状态示例</span>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
