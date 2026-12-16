import { defineEntity, p } from '@mikro-orm/core';
import { Role } from '../role/role.entity.js';
import { User } from './user.entity.js';

/** 用户–角色关联 — sys_user_role */
export const UserRoleSchema = defineEntity({
  name: 'UserRole',
  tableName: 'sys_user_role',
  properties: {
    user: () => p.manyToOne(User).primary().joinColumn('user_id'),
    role: () => p.manyToOne(Role).primary().joinColumn('role_id'),
  },
});

export class UserRole extends UserRoleSchema.class {}

UserRoleSchema.setClass(UserRole);
