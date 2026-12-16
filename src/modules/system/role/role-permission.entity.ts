import { defineEntity, p } from '@mikro-orm/core';
import { Permission } from '../permission/permission.entity.js';
import { Role } from './role.entity.js';

/** 角色–权限关联 — sys_role_permission（接口鉴权查此表） */
export const RolePermissionSchema = defineEntity({
  name: 'RolePermission',
  tableName: 'sys_role_permission',
  properties: {
    role: () =>
      p
        .manyToOne(Role)
        .primary()
        .joinColumn('role_id')
        .deleteRule('cascade'),
    permission: () =>
      p
        .manyToOne(Permission)
        .primary()
        .joinColumn('permission_id')
        .deleteRule('cascade'),
  },
});

export class RolePermission extends RolePermissionSchema.class {}

RolePermissionSchema.setClass(RolePermission);
