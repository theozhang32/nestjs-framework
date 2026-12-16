import { Injectable } from '@nestjs/common';
import { BizException } from '../../common/errors/biz.exception.js';
import { ok } from '../../common/response/ajax-result.js';
import { NoticeReadRepository } from './notice-read.repository.js';
import {
  toNoticeTopView,
  toNoticeView,
  type NoticeView,
} from './notice.mapper.js';
import { NoticeRepository } from './notice.repository.js';
import {
  CreateNotice,
  NoticeListQuery,
  NoticeReadUsersQuery,
  UpdateNotice,
} from './notice.schemas.js';

const TOP_LIMIT = 5;

@Injectable()
export class NoticeService {
  constructor(
    private readonly notices: NoticeRepository,
    private readonly reads: NoticeReadRepository,
  ) {}

  async list(query: NoticeListQuery) {
    const [rows, total] = await this.notices.findPage(query);
    return { rows: rows.map(toNoticeView), total };
  }

  async findOne(noticeId: number): Promise<NoticeView> {
    return toNoticeView(await this.require(noticeId));
  }

  async create(input: CreateNotice, operatorName = ''): Promise<void> {
    await this.notices.add({
      noticeTitle: input.noticeTitle,
      noticeType: input.noticeType,
      noticeContent: input.noticeContent ?? null,
      status: input.status,
      remark: input.remark ?? null,
      operatorName,
    });
  }

  async update(input: UpdateNotice, operatorName = ''): Promise<void> {
    await this.require(input.noticeId);
    await this.notices.update(input.noticeId, {
      noticeTitle: input.noticeTitle,
      noticeType: input.noticeType,
      noticeContent: input.noticeContent ?? null,
      status: input.status,
      remark: input.remark ?? null,
      operatorName,
    });
  }

  async remove(noticeIds: number[]): Promise<void> {
    for (const noticeId of noticeIds) {
      await this.require(noticeId);
    }
    await this.reads.deleteByNoticeIds(noticeIds);
    await this.notices.deleteByIds(noticeIds);
  }

  async listTop(userId: number) {
    const notices = await this.notices.listOpenTop(TOP_LIMIT);
    const readIds = await this.reads.findReadNoticeIds(
      userId,
      notices.map((notice) => notice.noticeId),
    );
    const rows = notices.map((notice) =>
      toNoticeTopView(notice, readIds.has(notice.noticeId)),
    );
    const unreadCount = rows.filter((row) => !row.isRead).length;
    return { ...ok(rows), unreadCount };
  }

  async markRead(noticeId: number, userId: number): Promise<void> {
    await this.require(noticeId);
    await this.reads.markRead(noticeId, userId);
  }

  async markReadAll(noticeIds: number[], userId: number): Promise<void> {
    if (noticeIds.length === 0) {
      return;
    }
    await this.reads.markReadBatch(userId, noticeIds);
  }

  async listReadUsers(query: NoticeReadUsersQuery) {
    await this.require(query.noticeId);
    const [rows, total] = await this.reads.findReadUsersPage(query);
    return { rows, total };
  }

  private async require(noticeId: number) {
    const notice = await this.notices.findById(noticeId);
    if (!notice) {
      throw new BizException('公告不存在', 404);
    }
    return notice;
  }
}
