interface NodeRef {
  id: string
  parentId: string | null
}

export function topicTree<T extends NodeRef>(items: T[]) {
  const byId = new Map(items.map((item) => [item.id, item]))
  const branches = new Map<string, T[]>()
  for (const item of items) {
    const parent = item.parentId && byId.has(item.parentId) ? item.parentId : ''
    const siblings = branches.get(parent) ?? []
    siblings.push(item)
    branches.set(parent, siblings)
  }
  function path(item: T) {
    const result: T[] = []
    let node: T | undefined = item
    const seen = new Set<string>()
    while (node && !seen.has(node.id)) {
      seen.add(node.id)
      result.unshift(node)
      node = node.parentId ? byId.get(node.parentId) : undefined
    }
    return result
  }
  return { byId, path, children: (id: string) => branches.get(id) ?? [] }
}
