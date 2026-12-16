import { defineEntity, p } from '@mikro-orm/core';
import { Notice } from './notice.entity.js';
import { NoticeReadRepository } from './notice-read.repository.js';

/** 公告已读记录 — sys_notice_read */
export const NoticeReadSchema = defineEntity({
  name: 'NoticeRead',
  tableName: 'sys_notice_read',
  repository: () => NoticeReadRepository,
  uniques: [{ name: 'uk_user_notice', properties: ['userId', 'notice'] }],
  properties: {
    readId: p.bigint('number').primary().autoincrement(),
    notice: () => p.manyToOne(Notice).joinColumn('notice_id'),
    userId: p.bigint('number'),
    readTime: p.datetime(),
  },
});

export class NoticeRead extends NoticeReadSchema.class {}

NoticeReadSchema.setClass(NoticeRead);
