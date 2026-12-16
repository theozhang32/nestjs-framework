export type TreeSelect = {
  id: number;
  label: string;
  disabled: boolean;
  children: TreeSelect[];
};

export type FlatTreeNode = {
  id: number;
  parentId: number;
  label: string;
  disabled: boolean;
  order: number;
};

export function buildTreeSelect(nodes: FlatTreeNode[]): TreeSelect[] {
  const byId = new Map<number, TreeSelect>();
  for (const node of nodes) {
    byId.set(node.id, {
      id: node.id,
      label: node.label,
      disabled: node.disabled,
      children: [],
    });
  }
  const roots: TreeSelect[] = [];
  const ordered = [...nodes].sort(
    (a, b) => a.order - b.order || a.id - b.id,
  );
  for (const node of ordered) {
    const current = byId.get(node.id);
    if (!current) {
      continue;
    }
    const parent = node.parentId ? byId.get(node.parentId) : undefined;
    if (parent) {
      parent.children.push(current);
    } else {
      roots.push(current);
    }
  }
  return roots;
}

/**
 * deptCheckStrictly=1 时，已选节点若同时是其他已选节点的父级，则不放进 checkedKeys，
 * 交给前端树的父子联动回显。
 */
export function strictCheckedIds(
  linkedIds: number[],
  parentById: Map<number, number>,
  strict: boolean,
): number[] {
  if (!strict) {
    return linkedIds;
  }
  const linked = new Set(linkedIds);
  const parentIds = new Set<number>();
  for (const id of linkedIds) {
    const parentId = parentById.get(id);
    if (parentId != null && parentId !== 0 && linked.has(parentId)) {
      parentIds.add(parentId);
    }
  }
  return linkedIds.filter((id) => !parentIds.has(id));
}
