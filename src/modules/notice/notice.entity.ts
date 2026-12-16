import { defineEntity, p } from '@mikro-orm/core';
import { auditedProperties } from '../../common/entities/audited.properties.js';
import { NoticeRepository } from './notice.repository.js';

/** 通知公告 — sys_notice */
export const NoticeSchema = defineEntity({
  name: 'Notice',
  tableName: 'sys_notice',
  repository: () => NoticeRepository,
  properties: {
    noticeId: p.integer().primary().autoincrement(),
    noticeTitle: p.string().length(50),
    noticeType: p.string().length(1).columnType('char(1)'),
    noticeContent: p.text().nullable(),
    status: p.string().length(1).default('0').columnType('char(1)'),
    ...auditedProperties,
    remark: p.string().length(255).nullable(),
  },
});

export class Notice extends NoticeSchema.class {
  isOpen(): boolean {
    return this.status === '0';
  }

  isAnnouncement(): boolean {
    return this.noticeType === '2';
  }
}

NoticeSchema.setClass(Notice);
