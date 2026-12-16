import { defineEntity, p } from '@mikro-orm/core';
import { Post } from '../post/post.entity.js';
import { User } from './user.entity.js';

/** 用户–岗位关联 — sys_user_post */
export const UserPostSchema = defineEntity({
  name: 'UserPost',
  tableName: 'sys_user_post',
  properties: {
    user: () => p.manyToOne(User).primary().joinColumn('user_id'),
    post: () => p.manyToOne(Post).primary().joinColumn('post_id'),
  },
});

export class UserPost extends UserPostSchema.class {}

UserPostSchema.setClass(UserPost);
