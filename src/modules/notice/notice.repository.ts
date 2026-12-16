import { FilterQuery } from '@mikro-orm/core';
import { EntityRepository } from '@mikro-orm/mysql';
import { likeContains } from '../../common/orm/like.js';
import { resolveOrder } from '../../common/orm/order.js';
import { STATUS_NORMAL } from '../system/shared/status.js';
import { Notice } from './notice.entity.js';
import { NoticeListQuery } from './notice.schemas.js';

const NOTICE_ORDER = [
  'noticeId',
  'noticeTitle',
  'noticeType',
  'status',
  'createTime',
] as const;

export type NoticeWrite = {
  noticeTitle: string;
  noticeType: string;
  noticeContent: string | null;
  status: string;
  remark: string | null;
  operatorName: string;
};

export class NoticeRepository extends EntityRepository<Notice> {
  findPage(query: NoticeListQuery): Promise<[Notice[], number]> {
    const where: FilterQuery<Notice> = {
      ...(query.noticeTitle
        ? { noticeTitle: { $like: likeContains(query.noticeTitle) } }
        : {}),
      ...(query.noticeType ? { noticeType: query.noticeType } : {}),
      ...(query.createBy
        ? { createBy: { $like: likeContains(query.createBy) } }
        : {}),
    };
    return this.findAndCount(where, {
      limit: query.pageSize,
      offset: (query.pageNum - 1) * query.pageSize,
      orderBy: resolveOrder(query.orderByColumn, query.isAsc, NOTICE_ORDER, {
        noticeId: 'desc',
      }),
    });
  }

  listOpenTop(limit: number): Promise<Notice[]> {
    return this.find(
      { status: STATUS_NORMAL },
      { orderBy: { noticeId: 'desc' }, limit },
    );
  }

  findById(noticeId: number): Promise<Notice | null> {
    return this.findOne({ noticeId });
  }

  async add(input: NoticeWrite): Promise<Notice> {
    const notice = this.create({
      noticeTitle: input.noticeTitle,
      noticeType: input.noticeType,
      noticeContent: input.noticeContent,
      status: input.status,
      createBy: input.operatorName,
      createTime: new Date(),
      updateBy: '',
      remark: input.remark,
    });
    await this.em.flush();
    return notice;
  }

  async update(noticeId: number, input: NoticeWrite): Promise<boolean> {
    const notice = await this.findById(noticeId);
    if (!notice) {
      return false;
    }
    notice.noticeTitle = input.noticeTitle;
    notice.noticeType = input.noticeType;
    notice.noticeContent = input.noticeContent;
    notice.status = input.status;
    notice.remark = input.remark;
    notice.updateBy = input.operatorName;
    notice.updateTime = new Date();
    await this.em.flush();
    return true;
  }

  deleteByIds(noticeIds: number[]): Promise<number> {
    if (noticeIds.length === 0) {
      return Promise.resolve(0);
    }
    return this.nativeDelete({ noticeId: { $in: noticeIds } });
  }
}
