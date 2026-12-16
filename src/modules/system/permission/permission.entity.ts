import { defineEntity, p } from '@mikro-orm/core';
import { PermissionRepository } from './permission.repository.js';

/** 权限（聚合根）— sys_permission；权限码全局唯一 */
export const PermissionSchema = defineEntity({
  name: 'Permission',
  tableName: 'sys_permission',
  repository: () => PermissionRepository,
  uniques: [{ name: 'uk_permission_code', properties: ['code'] }],
  properties: {
    permissionId: p.bigint('number').primary().autoincrement(),
    code: p.string().length(100),
    name: p.string().length(50),
    status: p.string().length(1).default('0').columnType('char(1)'),
  },
});

export class Permission extends PermissionSchema.class {
  isEnabled(): boolean {
    return this.status === '0';
  }
}

PermissionSchema.setClass(Permission);
