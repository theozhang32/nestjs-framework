import { defineEntity, p } from '@mikro-orm/core';
import { Dept } from '../dept/dept.entity.js';
import { Role } from './role.entity.js';

/** 角色–部门关联 — sys_role_dept（自定义 data_scope） */
export const RoleDeptSchema = defineEntity({
  name: 'RoleDept',
  tableName: 'sys_role_dept',
  properties: {
    role: () => p.manyToOne(Role).primary().joinColumn('role_id'),
    dept: () => p.manyToOne(Dept).primary().joinColumn('dept_id'),
  },
});

export class RoleDept extends RoleDeptSchema.class {}

RoleDeptSchema.setClass(RoleDept);
