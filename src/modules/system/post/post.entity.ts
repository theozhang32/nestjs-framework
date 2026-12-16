import { defineEntity, p } from '@mikro-orm/core';
import {
  auditedProperties,
  remarkProperties,
} from '../../../common/entities/audited.properties.js';
import { PostRepository } from './post.repository.js';

/** 岗位（聚合根）— sys_post */
export const PostSchema = defineEntity({
  name: 'Post',
  tableName: 'sys_post',
  repository: () => PostRepository,
  properties: {
    postId: p.bigint('number').primary().autoincrement(),
    postCode: p.string().length(64),
    postName: p.string().length(50),
    postSort: p.integer(),
    status: p.string().length(1).columnType('char(1)'),
    ...auditedProperties,
    ...remarkProperties,
  },
});

export class Post extends PostSchema.class {
  isEnabled(): boolean {
    return this.status === '0';
  }
}

PostSchema.setClass(Post);
