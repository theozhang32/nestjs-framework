import type { RouteTreeNode } from '../system/route/route-access.js';

/** 若依前端 RouterVo（契约字段） */
export type RouterVo = {
  name: string;
  path: string;
  hidden: boolean;
  redirect?: string;
  component?: string;
  query?: string;
  alwaysShow?: boolean;
  meta: {
    title: string;
    icon: string;
    noCache: boolean;
    link: string | null;
  };
  children?: RouterVo[];
};

/**
 * 将领域路由树映射为若依 getRouters 形状。
 * group → ParentView/Layout；page → 组件路径；link → InnerLink。
 */
export function toRouterVos(nodes: RouteTreeNode[]): RouterVo[] {
  return nodes.map((node) => toRouterVo(node, true));
}

function toRouterVo(node: RouteTreeNode, isRoot: boolean): RouterVo {
  const children = node.children.map((child) => toRouterVo(child, false));
  const hidden = node.hideInMenu === 1;
  const meta = {
    title: node.title,
    icon: node.icon,
    noCache: false,
    link: node.routeType === 'link' ? node.path : null,
  };

  if (node.routeType === 'group') {
    const vo: RouterVo = {
      name: node.name,
      path: isRoot ? `/${node.path.replace(/^\//, '')}` : node.path,
      hidden,
      redirect: children.length > 0 ? 'noRedirect' : undefined,
      component: isRoot ? 'Layout' : 'ParentView',
      alwaysShow: children.length > 1 ? true : undefined,
      meta,
    };
    if (children.length > 0) {
      vo.children = children;
    }
    return vo;
  }

  if (node.routeType === 'link') {
    return {
      name: node.name,
      path: node.path,
      hidden,
      component: 'InnerLink',
      meta,
    };
  }

  return {
    name: node.name,
    path: node.path,
    hidden,
    component: node.component ?? undefined,
    meta,
    ...(children.length > 0 ? { children } : {}),
  };
}
