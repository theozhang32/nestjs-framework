import { Injectable } from '@nestjs/common';
import { BizException } from '../../common/errors/biz.exception.js';
import { NoticeErrorCodes } from './error-codes.js';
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

  /** 按条件分页查询通知公告。 */
  async list(query: NoticeListQuery) {
    const [rows, total] = await this.notices.findPage(query);
    return { rows: rows.map(toNoticeView), total };
  }

  /** 查询通知公告详情。 */
  async findOne(noticeId: number): Promise<NoticeView> {
    return toNoticeView(await this.require(noticeId));
  }

  /** 新增通知公告。 */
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

  /** 修改通知公告。 */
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

  /** 删除通知公告及其已读记录。 */
  async remove(noticeIds: number[]): Promise<void> {
    for (const noticeId of noticeIds) {
      await this.require(noticeId);
    }
    await this.reads.deleteByNoticeIds(noticeIds);
    await this.notices.deleteByIds(noticeIds);
  }

  /** 查询当前用户的顶部通知及未读数。 */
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

  /** 将一条通知标为已读。 */
  async markRead(noticeId: number, userId: number): Promise<void> {
    await this.require(noticeId);
    await this.reads.markRead(noticeId, userId);
  }

  /** 将多条通知标为已读。 */
  async markReadAll(noticeIds: number[], userId: number): Promise<void> {
    if (noticeIds.length === 0) {
      return;
    }
    await this.reads.markReadBatch(userId, noticeIds);
  }

  /** 分页查询某条公告的已读用户。 */
  async listReadUsers(query: NoticeReadUsersQuery) {
    await this.require(query.noticeId);
    const [rows, total] = await this.reads.findReadUsersPage(query);
    return { rows, total };
  }

  private async require(noticeId: number) {
    const notice = await this.notices.findById(noticeId);
    if (!notice) {
      throw new BizException(NoticeErrorCodes.NOT_FOUND);
    }
    return notice;
  }
}
