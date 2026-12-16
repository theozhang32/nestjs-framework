import { STATUS_NORMAL } from '../shared/status.js';

export type RouteAccessNode = {
  routeId: number;
  parentId: number;
  routeType: string;
  name: string;
  path: string;
  component: string | null;
  title: string;
  icon: string;
  orderNum: number;
  hideInMenu: number;
  status: string;
  permissionCode: string | null;
};

export type RouteTreeNode = {
  routeId: number;
  parentId: number;
  routeType: string;
  name: string;
  path: string;
  component: string | null;
  title: string;
  icon: string;
  orderNum: number;
  hideInMenu: number;
  permissionCode: string | null;
  children: RouteTreeNode[];
};

/**
 * 登录用户可见的路由树。
 * permissionCode 为空表示已登录即可；否则权限码须在集合内。
 * `all` 表示超管（已展开为全部权限码时也可传集合）。
 * 目录没有可访问的子节点时去掉。hideInMenu 原样返回，由前端决定是否进菜单。
 */
export function accessibleRouteTree(
  routes: RouteAccessNode[],
  codes: ReadonlySet<string> | 'all',
): RouteTreeNode[] {
  const byId = new Map(routes.map((route) => [route.routeId, route]));
  const included = routes.filter((route) => chainAllowed(route, byId, codes));
  return pruneEmptyGroups(buildTree(included));
}

export function parentLinkProblem(
  routeId: number | undefined,
  parentId: number,
  parentById: Map<number, number>,
): 'missing' | 'cycle' | null {
  if (parentId === 0) {
    return null;
  }
  if (!parentById.has(parentId)) {
    return 'missing';
  }
  const seen = new Set<number>();
  let current = parentId;
  while (current !== 0) {
    if (routeId != null && current === routeId) {
      return 'cycle';
    }
    if (seen.has(current)) {
      return 'cycle';
    }
    seen.add(current);
    const next = parentById.get(current);
    if (next == null) {
      return 'missing';
    }
    current = next;
  }
  return null;
}

function chainAllowed(
  route: RouteAccessNode,
  byId: Map<number, RouteAccessNode>,
  codes: ReadonlySet<string> | 'all',
): boolean {
  const seen = new Set<number>();
  let current: RouteAccessNode | undefined = route;
  while (current) {
    if (seen.has(current.routeId)) {
      return false;
    }
    seen.add(current.routeId);
    if (!nodeAllowed(current, codes)) {
      return false;
    }
    if (!current.parentId) {
      return true;
    }
    current = byId.get(current.parentId);
    if (!current) {
      return false;
    }
  }
  return false;
}

function nodeAllowed(
  route: RouteAccessNode,
  codes: ReadonlySet<string> | 'all',
): boolean {
  if (route.status !== STATUS_NORMAL) {
    return false;
  }
  if (route.permissionCode == null || route.permissionCode === '') {
    return true;
  }
  return codes === 'all' || codes.has(route.permissionCode);
}

function buildTree(routes: RouteAccessNode[]): RouteTreeNode[] {
  const nodes = new Map<number, RouteTreeNode>();
  for (const route of routes) {
    nodes.set(route.routeId, {
      routeId: route.routeId,
      parentId: route.parentId,
      routeType: route.routeType,
      name: route.name,
      path: route.path,
      component: route.component,
      title: route.title,
      icon: route.icon,
      orderNum: route.orderNum,
      hideInMenu: route.hideInMenu,
      permissionCode: route.permissionCode,
      children: [],
    });
  }
  const roots: RouteTreeNode[] = [];
  for (const route of routes) {
    const node = nodes.get(route.routeId);
    if (!node) {
      continue;
    }
    const parent = route.parentId ? nodes.get(route.parentId) : undefined;
    if (parent) {
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  }
  sortTree(roots);
  return roots;
}

function sortTree(nodes: RouteTreeNode[]): void {
  nodes.sort((a, b) => a.orderNum - b.orderNum || a.routeId - b.routeId);
  for (const node of nodes) {
    sortTree(node.children);
  }
}

function pruneEmptyGroups(nodes: RouteTreeNode[]): RouteTreeNode[] {
  const next: RouteTreeNode[] = [];
  for (const node of nodes) {
    node.children = pruneEmptyGroups(node.children);
    if (node.routeType === 'group' && node.children.length === 0) {
      continue;
    }
    next.push(node);
  }
  return next;
}
