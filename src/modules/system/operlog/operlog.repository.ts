import { FilterQuery } from '@mikro-orm/core';
import { EntityRepository } from '@mikro-orm/mysql';
import { parseDateEnd, parseDateTime } from '../../../common/datetime.js';
import { likeContains } from '../../../common/orm/like.js';
import { resolveOrder } from '../../../common/orm/order.js';
import { OperLog } from './operlog.entity.js';
import { OperLogListQuery } from './operlog.schemas.js';

const OPER_LOG_ORDER = [
  'operId',
  'title',
  'businessType',
  'operName',
  'status',
  'operTime',
  'costTime',
] as const;

export class OperLogRepository extends EntityRepository<OperLog> {
  findPage(query: OperLogListQuery): Promise<[OperLog[], number]> {
    let where: FilterQuery<OperLog> = {
      ...(query.title ? { title: { $like: likeContains(query.title) } } : {}),
      ...(query.operName
        ? { operName: { $like: likeContains(query.operName) } }
        : {}),
      ...(query.businessType != null
        ? { businessType: query.businessType }
        : {}),
      ...(query.businessTypes && query.businessTypes.length > 0
        ? { businessType: { $in: query.businessTypes } }
        : {}),
      ...(query.status != null ? { status: query.status } : {}),
    };
    const operTime = this.timeRange(query.beginTime, query.endTime);
    if (operTime) {
      where = { $and: [where, { operTime }] };
    }
    return this.findAndCount(where, {
      limit: query.pageSize,
      offset: (query.pageNum - 1) * query.pageSize,
      orderBy: resolveOrder(query.orderByColumn, query.isAsc, OPER_LOG_ORDER, {
        operId: 'desc',
      }),
    });
  }

  deleteByIds(operIds: number[]): Promise<number> {
    if (operIds.length === 0) {
      return Promise.resolve(0);
    }
    return this.nativeDelete({ operId: { $in: operIds } });
  }

  clean(): Promise<number> {
    return this.nativeDelete({});
  }

  async add(input: {
    title: string;
    businessType: number;
    method: string;
    requestMethod: string;
    operatorType: number;
    operName: string;
    deptName: string;
    operUrl: string;
    operIp: string;
    operLocation: string;
    operParam: string;
    jsonResult: string;
    status: number;
    errorMsg: string;
    operTime: Date;
    costTime: number;
  }): Promise<void> {
    const row = this.create({
      title: input.title,
      businessType: input.businessType,
      method: input.method,
      requestMethod: input.requestMethod,
      operatorType: input.operatorType,
      operName: input.operName,
      deptName: input.deptName,
      operUrl: input.operUrl,
      operIp: input.operIp,
      operLocation: input.operLocation,
      operParam: input.operParam,
      jsonResult: input.jsonResult,
      status: input.status,
      errorMsg: input.errorMsg,
      operTime: input.operTime,
      costTime: input.costTime,
    });
    await this.em.flush();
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
