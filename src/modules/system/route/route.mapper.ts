import type { Ref } from '@mikro-orm/core';
import { Route } from './route.entity.js';
import { Permission } from '../permission/permission.entity.js';
import { RouteAccessNode } from './route-access.js';

export type RouteView = {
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
  permissionId: number | null;
  permissionCode: string | null;
  status: string;
};

export function toRouteView(route: Route): RouteView {
  const permission = readPermission(route.permission);
  return {
    routeId: route.routeId,
    parentId: route.parentId,
    routeType: route.routeType,
    name: route.name,
    path: route.path,
    component: route.component ?? null,
    title: route.title,
    icon: route.icon,
    orderNum: route.orderNum,
    hideInMenu: route.hideInMenu,
    permissionId: permission?.permissionId ?? null,
    permissionCode: permission?.code ?? null,
    status: route.status,
  };
}

export function toRouteAccessNode(route: Route): RouteAccessNode {
  const view = toRouteView(route);
  return {
    routeId: view.routeId,
    parentId: view.parentId,
    routeType: view.routeType,
    name: view.name,
    path: view.path,
    component: view.component,
    title: view.title,
    icon: view.icon,
    orderNum: view.orderNum,
    hideInMenu: view.hideInMenu,
    status: view.status,
    permissionCode: view.permissionCode,
  };
}

function readPermission(
  permission: Ref<Permission> | null | undefined,
): Permission | null {
  if (!permission?.isInitialized()) {
    return null;
  }
  return permission.unwrap();
}
