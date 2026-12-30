import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import { Icon, type IconName } from './icon'
import { cx } from './cx'

export interface MenuItem {
  id: string
  label: string
  icon?: IconName
  detail?: string
  tone?: 'danger'
  disabled?: boolean
  checked?: boolean
  onSelect: () => void
}

interface MenuProps {
  items: MenuItem[]
  label: string
  triggerLabel: string
  triggerContent: ReactNode
  header?: { avatar?: ReactNode; title: string; meta?: string }
  align?: 'start' | 'end'
  triggerClassName?: string
  buttonRef?: RefObject<HTMLButtonElement | null>
  tooltip?: string
}

export function Menu({
  items,
  label,
  triggerLabel,
  triggerContent,
  header,
  align = 'end',
  triggerClassName,
  buttonRef,
  tooltip,
}: MenuProps) {
  const [open, setOpen] = useState(false)
  const localTrigger = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLUListElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const menuId = useId()
  const trigger = buttonRef ?? localTrigger
  const radio = items.some((item) => item.checked !== undefined)

  useEffect(() => {
    if (!open) return
    const first = menu.current?.querySelector<HTMLElement>(
      ':is([role="menuitem"], [role="menuitemradio"]):not([disabled])',
    )
    first?.focus()
    function closeOnPointerDown(event: PointerEvent) {
      if (!(event.target instanceof Node)) return
      if (
        !trigger.current?.contains(event.target) &&
        !panel.current?.contains(event.target)
      ) {
        setOpen(false)
      }
    }
    window.addEventListener('pointerdown', closeOnPointerDown)
    return () => {
      window.removeEventListener('pointerdown', closeOnPointerDown)
    }
  }, [open, trigger])

  function focusItem(kind: 'next' | 'previous' | 'first' | 'last') {
    const items = Array.from(
      menu.current?.querySelectorAll<HTMLElement>(
        ':is([role="menuitem"], [role="menuitemradio"]):not([disabled])',
      ) ?? [],
    )
    if (items.length === 0) return
    const currentIndex = items.indexOf(document.activeElement as HTMLElement)
    let nextIndex
    if (kind === 'first') nextIndex = 0
    else if (kind === 'last') nextIndex = items.length - 1
    else if (kind === 'next')
      nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % items.length
    else
      nextIndex =
        currentIndex < 0
          ? items.length - 1
          : (currentIndex - 1 + items.length) % items.length
    items[nextIndex]?.focus()
  }

  function handleMenuKeyDown(event: ReactKeyboardEvent<HTMLUListElement>) {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        focusItem('next')
        break
      case 'ArrowUp':
        event.preventDefault()
        focusItem('previous')
        break
      case 'Home':
        event.preventDefault()
        focusItem('first')
        break
      case 'End':
        event.preventDefault()
        focusItem('last')
        break
      case 'Escape':
        event.preventDefault()
        setOpen(false)
        trigger.current?.focus()
        break
      case 'Tab':
        setOpen(false)
        break
      default:
        break
    }
  }

  const regular = items.filter((item) => item.tone !== 'danger')
  const dangerous = items.filter((item) => item.tone === 'danger')

  function renderItem(item: MenuItem, index: number) {
    return (
      <li key={item.id} role="none">
        <button
          className={cx(
            'oc-menu__item',
            item.tone === 'danger' && 'oc-menu__item--danger',
          )}
          type="button"
          role={radio ? 'menuitemradio' : 'menuitem'}
          aria-checked={radio ? Boolean(item.checked) : undefined}
          disabled={item.disabled}
          style={{ animationDelay: `${String(index * 35)}ms` }}
          onClick={() => {
            setOpen(false)
            trigger.current?.focus()
            item.onSelect()
          }}
        >
          {item.icon && (
            <span className="oc-menu__icon" aria-hidden="true">
              <Icon name={item.icon} size={16} />
            </span>
          )}
          <span className="oc-menu__copy">
            <span className="oc-menu__label">{item.label}</span>
            {item.detail && (
              <span className="oc-menu__detail">{item.detail}</span>
            )}
          </span>
          {item.checked && (
            <span className="oc-menu__check" aria-hidden="true">
              <Icon name="check" size={15} />
            </span>
          )}
        </button>
      </li>
    )
  }

  return (
    <div className="oc-menu-anchor">
      <button
        ref={trigger}
        className={cx('oc-menu-trigger', triggerClassName)}
        type="button"
        aria-label={triggerLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        data-tooltip={tooltip}
        onClick={() => {
          setOpen((current) => !current)
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            setOpen(true)
          }
        }}
      >
        {triggerContent}
      </button>
      {open && (
        <div ref={panel} className={cx('oc-menu', `oc-menu--${align}`)}>
          {header && (
            <div className="oc-menu__header">
              {header.avatar}
              <span className="oc-menu__header-copy">
                <strong>{header.title}</strong>
                {header.meta && <span>{header.meta}</span>}
              </span>
            </div>
          )}
          <ul
            ref={menu}
            className="oc-menu__list"
            id={menuId}
            role="menu"
            aria-label={label}
            onKeyDown={handleMenuKeyDown}
          >
            {regular.map((item, index) => renderItem(item, index))}
            {dangerous.length > 0 && (
              <li className="oc-menu__separator" role="separator" />
            )}
            {dangerous.map((item, index) =>
              renderItem(item, regular.length + index),
            )}
          </ul>
        </div>
      )}
    </div>
  )
}

interface DialogProps {
  size?: 'compact' | 'form' | 'wide'
  open: boolean
  onClose: () => void
  title: ReactNode
  description?: ReactNode
  children?: ReactNode
  actions?: ReactNode
  closeLabel?: string
}

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  actions,
  size = 'compact',
  closeLabel = '关闭',
}: DialogProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (open && !element.open) element.showModal()
    if (!open && element.open) element.close()
  }, [open])

  return (
    <dialog
      ref={dialog}
      className="oc-dialog"
      data-size={size}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <span className="oc-dialog__grab" aria-hidden="true" />
      <div className="oc-dialog__head">
        <div>
          <h2 id={titleId}>{title}</h2>
          {description && <p id={descriptionId}>{description}</p>}
        </div>
        <button
          className="oc-icon-btn oc-dialog__close"
          type="button"
          aria-label={closeLabel}
          title={closeLabel}
          onClick={onClose}
        >
          <Icon name="close" size={18} />
        </button>
      </div>
      {children && <div className="oc-dialog__body">{children}</div>}
      {actions && <div className="oc-dialog__actions">{actions}</div>}
    </dialog>
  )
}
