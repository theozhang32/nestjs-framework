import { FilterQuery } from '@mikro-orm/core';
import { EntityRepository } from '@mikro-orm/mysql';
import { parseDateEnd, parseDateTime } from '../../../common/datetime.js';
import { likeContains } from '../../../common/orm/like.js';
import { resolveOrder } from '../../../common/orm/order.js';
import { Logininfor } from './logininfor.entity.js';
import { LogininforListQuery } from './logininfor.schemas.js';

const LOGIN_ORDER = [
  'infoId',
  'userName',
  'ipaddr',
  'status',
  'loginTime',
] as const;

export class LogininforRepository extends EntityRepository<Logininfor> {
  findPage(query: LogininforListQuery): Promise<[Logininfor[], number]> {
    let where: FilterQuery<Logininfor> = {
      ...(query.ipaddr
        ? { ipaddr: { $like: likeContains(query.ipaddr) } }
        : {}),
      ...(query.userName
        ? { userName: { $like: likeContains(query.userName) } }
        : {}),
      ...(query.status ? { status: query.status } : {}),
    };
    const loginTime = this.timeRange(query.beginTime, query.endTime);
    if (loginTime) {
      where = { $and: [where, { loginTime }] };
    }
    return this.findAndCount(where, {
      limit: query.pageSize,
      offset: (query.pageNum - 1) * query.pageSize,
      orderBy: resolveOrder(query.orderByColumn, query.isAsc, LOGIN_ORDER, {
        infoId: 'desc',
      }),
    });
  }

  deleteByIds(infoIds: number[]): Promise<number> {
    if (infoIds.length === 0) {
      return Promise.resolve(0);
    }
    return this.nativeDelete({ infoId: { $in: infoIds } });
  }

  clean(): Promise<number> {
    return this.nativeDelete({});
  }

  async add(input: {
    userName: string;
    status: string;
    ipaddr: string;
    msg: string;
    browser?: string;
    os?: string;
    loginLocation?: string;
  }): Promise<Logininfor> {
    const row = this.create({
      userName: input.userName,
      status: input.status,
      ipaddr: input.ipaddr,
      msg: input.msg,
      browser: input.browser ?? '',
      os: input.os ?? '',
      loginLocation: input.loginLocation ?? '',
      loginTime: new Date(),
    });
    await this.em.flush();
    return row;
  }

  private timeRange(begin?: string, end?: string) {
    if (!begin && !end) {
      return undefined;
    }
    return {
      ...(begin ? { $gte: parseDateTime(begin) } : {}),
      ...(end ? { $lte: parseDateEnd(end) } : {}),
    };
  }
}
