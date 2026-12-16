import {
  UniqueConstraintViolationException,
  ref,
} from '@mikro-orm/core';
import { EntityRepository } from '@mikro-orm/mysql';
import { formatDateTime } from '../../common/datetime.js';
import { likeContains } from '../../common/orm/like.js';
import { Notice } from './notice.entity.js';
import { NoticeRead } from './notice-read.entity.js';
import type { NoticeReadUserView } from './notice.mapper.js';
import { NoticeReadUsersQuery } from './notice.schemas.js';

type ReadUserRow = {
  userId: number;
  userName: string;
  nickName: string;
  deptName: string | null;
  phonenumber: string;
  readTime: Date | string;
};

export class NoticeReadRepository extends EntityRepository<NoticeRead> {
  async findReadNoticeIds(
    userId: number,
    noticeIds: number[],
  ): Promise<Set<number>> {
    if (noticeIds.length === 0) {
      return new Set();
    }
    const rows = await this.find({
      userId,
      notice: { $in: noticeIds },
    });
    return new Set(rows.map((row) => ref(row.notice).noticeId));
  }

  async markRead(noticeId: number, userId: number): Promise<void> {
    this.create({
      notice: this.em.getReference(Notice, noticeId),
      userId,
      readTime: new Date(),
    });
    try {
      await this.em.flush();
    } catch (error) {
      if (error instanceof UniqueConstraintViolationException) {
        return;
      }
      throw error;
    }
  }

  async markReadBatch(userId: number, noticeIds: number[]): Promise<void> {
    if (noticeIds.length === 0) {
      return;
    }
    const existing = await this.findReadNoticeIds(userId, noticeIds);
    const now = new Date();
    for (const noticeId of noticeIds) {
      if (existing.has(noticeId)) {
        continue;
      }
      this.create({
        notice: this.em.getReference(Notice, noticeId),
        userId,
        readTime: now,
      });
    }
    try {
      await this.em.flush();
    } catch (error) {
      if (error instanceof UniqueConstraintViolationException) {
        return;
      }
      throw error;
    }
  }

  deleteByNoticeIds(noticeIds: number[]): Promise<number> {
    if (noticeIds.length === 0) {
      return Promise.resolve(0);
    }
    return this.nativeDelete({ notice: { $in: noticeIds } });
  }

  async findReadUsersPage(
    query: NoticeReadUsersQuery,
  ): Promise<[NoticeReadUserView[], number]> {
    const offset = (query.pageNum - 1) * query.pageSize;
    const params: unknown[] = [query.noticeId];
    let searchSql = '';
    if (query.searchValue) {
      const like = likeContains(query.searchValue);
      searchSql = ` and (u.user_name like ? or u.nick_name like ?)`;
      params.push(like, like);
    }

    const countRows = await this.em
      .getConnection()
      .execute<{ cnt: number }[]>(
        `select count(*) as cnt
         from sys_notice_read r
         inner join sys_user u on u.user_id = r.user_id and u.del_flag = '0'
         where r.notice_id = ?${searchSql}`,
        params,
      );
    const total = Number(countRows[0]?.cnt ?? 0);

    const rows = await this.em.getConnection().execute<ReadUserRow[]>(
      `select
         u.user_id as userId,
         u.user_name as userName,
         u.nick_name as nickName,
         d.dept_name as deptName,
         u.phonenumber as phonenumber,
         r.read_time as readTime
       from sys_notice_read r
       inner join sys_user u on u.user_id = r.user_id and u.del_flag = '0'
       left join sys_dept d on d.dept_id = u.dept_id
       where r.notice_id = ?${searchSql}
       order by r.read_time desc
       limit ? offset ?`,
      [...params, query.pageSize, offset],
    );

    return [
      rows.map((row) => ({
        userId: Number(row.userId),
        userName: row.userName,
        nickName: row.nickName,
        deptName: row.deptName ?? null,
        phonenumber: row.phonenumber,
        readTime: formatDateTime(row.readTime),
      })),
      total,
    ];
  }
}
