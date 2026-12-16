import { defineEntity, p } from '@mikro-orm/core';
import {
  auditedProperties,
  remarkProperties,
  softDeleteProperties,
} from '../../../common/entities/audited.properties.js';
import { Dept } from '../dept/dept.entity.js';
import { Permission } from '../permission/permission.entity.js';
import { RoleDept } from './role-dept.entity.js';
import { RolePermission } from './role-permission.entity.js';
import { RoleRepository } from './role.repository.js';

/**
 * 角色（聚合根）— sys_role
 * is_root=1 为超管唯一真相源，绕过功能权限与 data_scope。
 */
export const RoleSchema = defineEntity({
  name: 'Role',
  tableName: 'sys_role',
  repository: () => RoleRepository,
  properties: {
    roleId: p.bigint('number').primary().autoincrement(),
    roleName: p.string().length(30),
    roleKey: p.string().length(100),
    isRoot: p.tinyint().default(0),
    roleSort: p.integer(),
    dataScope: p.string().length(1).default('1').columnType('char(1)'),
    deptCheckStrictly: p.tinyint().default(1),
    status: p.string().length(1).columnType('char(1)'),
    ...softDeleteProperties,
    ...auditedProperties,
    ...remarkProperties,
    permissions: () =>
      p
        .manyToMany(Permission)
        .owner()
        .pivotEntity(() => RolePermission),
    depts: () =>
      p
        .manyToMany(Dept)
        .owner()
        .pivotEntity(() => RoleDept),
  },
});

export class Role extends RoleSchema.class {
  /** 超管判定：仅看 is_root，不看 role_key */
  isSuperAdmin(): boolean {
    return this.isRoot === 1;
  }

  isEnabled(): boolean {
    return this.status === '0' && this.delFlag === '0';
  }
}

RoleSchema.setClass(Role);
