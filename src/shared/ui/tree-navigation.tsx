import { useId, useState } from 'react'
import { Link } from 'react-router'
import { topicTree } from '../topic-tree'
import { ActionButton } from './button'
import './tree-navigation.css'

interface TreeNode {
  id: string
  parentId: string | null
  name: string
}

interface Expansion {
  open: boolean
  selectedId: string
}

/** A nested link navigation with independent disclosure controls. */
export function TreeNavigation({
  items,
  selectedId = '',
  href,
  onNavigate,
}: {
  items: TreeNode[]
  selectedId?: string
  href: (id: string) => string
  onNavigate?: () => void
}) {
  const prefix = useId()
  const [expansion, setExpansion] = useState<Record<string, Expansion>>({})
  const tree = topicTree(items)
  const current = tree.byId.get(selectedId)
  const path = new Set(current ? tree.path(current).map((node) => node.id) : [])
  const roots = tree.children('')

  function renderBranch(parent: string, depth: number, ancestors: Set<string>) {
    return tree
      .children(parent)
      .filter((node) => !ancestors.has(node.id))
      .map((node) => {
        const children = tree
          .children(node.id)
          .filter((child) => !ancestors.has(child.id) && child.id !== node.id)
        const hasChildren = children.length > 0
        const override = expansion[node.id]
        const defaultOpen =
          path.has(node.id) || (depth === 0 && roots.length === 1)
        const open =
          hasChildren &&
          (path.has(node.id) && override?.selectedId !== selectedId
            ? true
            : (override?.open ?? defaultOpen))
        const panelId = prefix + '-' + node.id
        return (
          <li className="oc-tree-nav__node" key={node.id}>
            <div className="oc-tree-nav__row">
              {hasChildren ? (
                <ActionButton
                  className="oc-tree-nav__toggle"
                  aria-label={(open ? '收起 ' : '展开 ') + node.name}
                  aria-expanded={open}
                  aria-controls={panelId}
                  onClick={() => {
                    setExpansion((previous) => ({
                      ...previous,
                      [node.id]: { open: !open, selectedId },
                    }))
                  }}
                >
                  <span className="oc-tree-nav__chevron" aria-hidden="true" />
                </ActionButton>
              ) : (
                <span className="oc-tree-nav__leaf" aria-hidden="true" />
              )}
              <Link
                className="oc-tree-nav__link"
                to={href(node.id)}
                aria-current={selectedId === node.id ? 'page' : undefined}
                onClick={onNavigate}
              >
                <span>{node.name}</span>
              </Link>
            </div>
            {hasChildren && (
              <ul
                id={panelId}
                className="oc-tree-nav__children"
                data-deep={depth >= 5}
                hidden={!open}
              >
                {open &&
                  renderBranch(
                    node.id,
                    depth + 1,
                    new Set([...ancestors, node.id]),
                  )}
              </ul>
            )}
          </li>
        )
      })
  }

  return <ul className="oc-tree-nav">{renderBranch('', 0, new Set())}</ul>
}
