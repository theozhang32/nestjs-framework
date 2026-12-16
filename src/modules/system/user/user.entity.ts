import { defineEntity, p } from '@mikro-orm/core';
import {
  auditedProperties,
  remarkProperties,
  softDeleteProperties,
} from '../../../common/entities/audited.properties.js';
import { Dept } from '../dept/dept.entity.js';
import { Post } from '../post/post.entity.js';
import { Role } from '../role/role.entity.js';
import { UserPost } from './user-post.entity.js';
import { UserRepository } from './user.repository.js';
import { UserRole } from './user-role.entity.js';

/** 用户（聚合根）— sys_user */
export const UserSchema = defineEntity({
  name: 'User',
  tableName: 'sys_user',
  repository: () => UserRepository,
  properties: {
    userId: p.bigint('number').primary().autoincrement(),
    dept: () =>
      p.manyToOne(Dept).nullable().joinColumn('dept_id').ref(),
    userName: p.string().length(30),
    nickName: p.string().length(30),
    userType: p.string().length(2).default('00'),
    email: p.string().length(50).default(''),
    /** DB 列名即为 phonenumber（无下划线） */
    phonenumber: p.string().length(11).default(''),
    sex: p.string().length(1).default('0').columnType('char(1)'),
    avatar: p.string().length(100).default(''),
    password: p.string().length(100).default('').hidden(),
    status: p.string().length(1).default('0').columnType('char(1)'),
    ...softDeleteProperties,
    loginIp: p.string().length(128).default(''),
    loginDate: p.datetime().nullable(),
    pwdUpdateDate: p.datetime().nullable(),
    ...auditedProperties,
    ...remarkProperties,
    roles: () =>
      p
        .manyToMany(Role)
        .owner()
        .pivotEntity(() => UserRole),
    posts: () =>
      p
        .manyToMany(Post)
        .owner()
        .pivotEntity(() => UserPost),
  },
});

export class User extends UserSchema.class {
  isEnabled(): boolean {
    return this.status === '0' && this.delFlag === '0';
  }
}

UserSchema.setClass(User);
