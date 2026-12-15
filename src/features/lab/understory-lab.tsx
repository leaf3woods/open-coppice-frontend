import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { Icon } from '../../shared/ui/icon'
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
  { name: 'open-coppice 组长', role: '队长', status: 'online' },
  { name: '知识助理', role: '成员', status: 'online' },
  { name: '发布复核', role: '成员', status: 'offline' },
] as const

const reasoningOptions = [
  { value: '', label: '使用宿主默认值' },
  { value: 'low', label: 'low' },
  { value: 'medium', label: 'medium' },
  { value: 'high', label: 'high' },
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

export function UnderstoryLab() {
  const [surface, setSurface] = useState<Surface>('understory')
  const [motion, setMotion] = useState(true)
  const [query, setQuery] = useState('')
  const [saveState, setSaveState] = useState<SaveState>('idle')
  const [privateRead, setPrivateRead] = useState(false)
  const [toastVisible, setToastVisible] = useState(false)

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
            知识在林冠，运行在林下。切换表面，检查按钮、输入、搜索、内容行和运行层组件在两种材质下的表现。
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
              主操作是苔绿实体按钮，次要操作靠描边和文字层级区分。按下时轻微回弹，加载与成功状态使用同一位置。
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
                查看全部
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
          </div>
        </section>

        <section className="u-section" aria-labelledby="u-fields-title">
          <div className="u-section__intro">
            <h2 id="u-fields-title">输入</h2>
            <p>
              字段保持大触达面积、清晰标签和可见焦点。错误不只靠颜色表达，开关的滑块使用轻微弹簧，减少机械感。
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
              <div className="u-empty">
                <p>没有匹配的示例条目。</p>
                <button
                  className="u-btn u-btn--quiet"
                  type="button"
                  onClick={() => {
                    setQuery('')
                  }}
                >
                  清除搜索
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
          </div>
        </section>

        <section className="u-section" aria-labelledby="u-runtime-title">
          <div className="u-section__intro">
            <h2 id="u-runtime-title">运行层</h2>
            <p>
              团队、角色和智能体是林下的主体。卡片展示状态、职责和运行偏好，成员列表让用户一眼看清谁在维持这个知识库。下方为示例数据。
            </p>
          </div>
          <div className="u-section__body">
            <article className="u-runtime" aria-labelledby="u-runtime-name">
              <div className="u-runtime__head">
                <span className="u-avatar" aria-hidden="true">
                  知
                </span>
                <div className="u-runtime__identity">
                  <span className="u-runtime__name-row">
                    <h3 id="u-runtime-name">知识助理</h3>
                    <span className="u-tag u-tag--leader">队长</span>
                  </span>
                  <p>查找资料，复核来源。</p>
                </div>
                <span className="u-status">
                  <span className="u-status__dot" aria-hidden="true" />
                  在线
                </span>
              </div>
              <dl className="u-runtime__meta">
                <div>
                  <dt>模型</dt>
                  <dd>宿主默认</dd>
                </div>
                <div>
                  <dt>推理强度</dt>
                  <dd>high</dd>
                </div>
                <div>
                  <dt>工作区</dt>
                  <dd>projects/release</dd>
                </div>
              </dl>
              <div className="u-runtime__actions">
                <button className="u-btn u-btn--secondary" type="button">
                  编辑资料
                </button>
                <button className="u-btn u-btn--quiet" type="button">
                  智能体授权
                  <span className="u-btn__icon">
                    <Icon name="key" size={16} />
                  </span>
                </button>
              </div>
            </article>
            <ul className="u-roster" aria-label="示例团队成员">
              {roster.map((member) => (
                <li className="u-roster__item" key={member.name}>
                  <span className="u-avatar u-avatar--small" aria-hidden="true">
                    {member.name.slice(0, 1)}
                  </span>
                  <span className="u-roster__name">{member.name}</span>
                  <span className="u-tag u-tag--quiet">{member.role}</span>
                  <span
                    className={
                      member.status === 'online'
                        ? 'u-status'
                        : 'u-status u-status--offline'
                    }
                  >
                    <span className="u-status__dot" aria-hidden="true" />
                    {member.status === 'online' ? '在线' : '已停用'}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="u-section" aria-labelledby="u-feedback-title">
          <div className="u-section__intro">
            <h2 id="u-feedback-title">反馈</h2>
            <p>
              保存、加载和提示都有明确的位置与退场。提示从下方浮起，骨架保持结构而不是一整块占位。
            </p>
          </div>
          <div className="u-section__body">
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
