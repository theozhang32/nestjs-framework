import {
  accessibleRouteTree,
  parentLinkProblem,
} from '../../../../src/modules/system/route/route-access.js';
import type { RouteAccessNode } from '../../../../src/modules/system/route/route-access.js';

function route(
  partial: Partial<RouteAccessNode> & Pick<RouteAccessNode, 'routeId'>,
): RouteAccessNode {
  return {
    parentId: 0,
    routeType: 'page',
    name: `n${partial.routeId}`,
    path: `p${partial.routeId}`,
    component: 'page/index',
    title: `t${partial.routeId}`,
    icon: '',
    orderNum: partial.routeId,
    hideInMenu: 0,
    status: '0',
    permissionCode: null,
    ...partial,
  };
}

describe('accessibleRouteTree', () => {
  const routes = [
    route({
      routeId: 1,
      routeType: 'group',
      name: 'system',
      path: 'system',
      component: null,
      title: '系统',
    }),
    route({
      routeId: 2,
      parentId: 1,
      name: 'user',
      permissionCode: 'system:user:list',
      hideInMenu: 1,
    }),
    route({
      routeId: 3,
      parentId: 1,
      name: 'role',
      permissionCode: 'system:role:list',
    }),
    route({
      routeId: 4,
      routeType: 'link',
      name: 'site',
      path: 'https://example.com',
      component: null,
      permissionCode: null,
    }),
    route({
      routeId: 5,
      routeType: 'group',
      name: 'empty',
      path: 'empty',
      component: null,
    }),
  ];

  it('只保留有权限的页面，并带上目录；空目录去掉；hideInMenu 原样返回', () => {
    const tree = accessibleRouteTree(routes, new Set(['system:user:list']));
    expect(tree.map((node) => node.name)).toEqual(['system', 'site']);
    expect(tree[0]?.children.map((node) => node.name)).toEqual(['user']);
    expect(tree[0]?.children[0]?.hideInMenu).toBe(1);
  });

  it('权限码为空的页面，登录即可访问', () => {
    const tree = accessibleRouteTree(
      [route({ routeId: 9, permissionCode: null })],
      new Set(),
    );
    expect(tree).toHaveLength(1);
  });

  it('停用路由不进入树', () => {
    const tree = accessibleRouteTree(
      [route({ routeId: 8, status: '1', permissionCode: null })],
      'all',
    );
    expect(tree).toEqual([]);
  });
});

describe('parentLinkProblem', () => {
  const parents = new Map<number, number>([
    [1, 0],
    [2, 1],
    [3, 2],
  ]);

  it('不能把上级选成自己或子孙', () => {
    expect(parentLinkProblem(1, 3, parents)).toBe('cycle');
    expect(parentLinkProblem(2, 2, parents)).toBe('cycle');
  });

  it('上级不存在', () => {
    expect(parentLinkProblem(2, 9, parents)).toBe('missing');
  });

  it('根节点没有上级问题', () => {
    expect(parentLinkProblem(2, 0, parents)).toBeNull();
    expect(parentLinkProblem(undefined, 1, parents)).toBeNull();
  });
});
