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
