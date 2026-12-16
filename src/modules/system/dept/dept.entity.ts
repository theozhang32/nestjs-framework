import { defineEntity, p } from '@mikro-orm/core';
import {
  auditedProperties,
  softDeleteProperties,
} from '../../../common/entities/audited.properties.js';
import { DeptRepository } from './dept.repository.js';

/**
 * 部门（聚合根）— sys_dept
 * 树形结构用 parentId + ancestors，不建自引用 FK。
 */
export const DeptSchema = defineEntity({
  name: 'Dept',
  tableName: 'sys_dept',
  repository: () => DeptRepository,
  properties: {
    deptId: p.bigint('number').primary().autoincrement(),
    parentId: p.bigint('number').default(0),
    ancestors: p.string().length(50).default(''),
    deptName: p.string().length(30).default(''),
    orderNum: p.integer().default(0),
    leader: p.string().length(20).nullable(),
    phone: p.string().length(11).nullable(),
    email: p.string().length(50).nullable(),
    status: p.string().length(1).default('0').columnType('char(1)'),
    ...softDeleteProperties,
    ...auditedProperties,
  },
});

export class Dept extends DeptSchema.class {
  isEnabled(): boolean {
    return this.status === '0' && this.delFlag === '0';
  }

  isRoot(): boolean {
    return this.parentId === 0;
  }
}

DeptSchema.setClass(Dept);
