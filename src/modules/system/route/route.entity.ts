import { defineEntity, p } from '@mikro-orm/core';
import { Permission } from '../permission/permission.entity.js';
import { RouteRepository } from './route.repository.js';

/**
 * 路由目录（聚合根）— sys_route
 * 后端为唯一真相源；route_type：group / page / link。
 * permission 为空表示已登录即可访问。
 */
export const RouteSchema = defineEntity({
  name: 'Route',
  tableName: 'sys_route',
  repository: () => RouteRepository,
  uniques: [
    { name: 'uk_route_name', properties: ['name'] },
    { name: 'uk_route_parent_path', properties: ['parentId', 'path'] },
  ],
  properties: {
    routeId: p.bigint('number').primary().autoincrement(),
    parentId: p.bigint('number').default(0),
    routeType: p.string().length(10),
    name: p.string().length(100),
    path: p.string().length(200).default(''),
    component: p.string().length(255).nullable(),
    title: p.string().length(50),
    icon: p.string().length(100).default(''),
    orderNum: p.integer().default(0),
    hideInMenu: p.tinyint().default(0),
    permission: () =>
      p
        .manyToOne(Permission)
        .nullable()
        .joinColumn('permission_id')
        .ref(),
    status: p.string().length(1).default('0').columnType('char(1)'),
  },
});

export class Route extends RouteSchema.class {
  isEnabled(): boolean {
    return this.status === '0';
  }

  isGroup(): boolean {
    return this.routeType === 'group';
  }

  isPage(): boolean {
    return this.routeType === 'page';
  }

  isLink(): boolean {
    return this.routeType === 'link';
  }

  /** hide_in_menu=1：可打开但不进菜单 */
  shownInMenu(): boolean {
    return this.hideInMenu === 0;
  }
}

RouteSchema.setClass(Route);
