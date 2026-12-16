import { FilterQuery } from '@mikro-orm/core';
import { EntityRepository } from '@mikro-orm/mysql';
import { parseDateEnd, parseDateTime } from '../../../common/datetime.js';
import { likeContains } from '../../../common/orm/like.js';
import { resolveOrder } from '../../../common/orm/order.js';
import { JobLog } from './job-log.entity.js';
import { JobLogListQuery } from './job.schemas.js';

const JOB_LOG_ORDER = [
  'jobLogId',
  'jobName',
  'jobGroup',
  'status',
  'createTime',
  'startTime',
] as const;

export type JobLogWrite = {
  jobName: string;
  jobGroup: string;
  invokeTarget: string;
  jobMessage: string;
  status: string;
  exceptionInfo: string;
  startTime: Date;
  endTime: Date;
};

export class JobLogRepository extends EntityRepository<JobLog> {
  findPage(query: JobLogListQuery): Promise<[JobLog[], number]> {
    let where: FilterQuery<JobLog> = {
      ...(query.jobName
        ? { jobName: { $like: likeContains(query.jobName) } }
        : {}),
      ...(query.jobGroup ? { jobGroup: query.jobGroup } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.invokeTarget
        ? { invokeTarget: { $like: likeContains(query.invokeTarget) } }
        : {}),
    };
    const createTime = this.timeRange(query.beginTime, query.endTime);
    if (createTime) {
      where = { $and: [where, { createTime }] };
    }
    return this.findAndCount(where, {
      limit: query.pageSize,
      offset: (query.pageNum - 1) * query.pageSize,
      orderBy: resolveOrder(query.orderByColumn, query.isAsc, JOB_LOG_ORDER, {
        createTime: 'desc',
      }),
    });
  }

  findById(jobLogId: number): Promise<JobLog | null> {
    return this.findOne({ jobLogId });
  }

  async add(input: JobLogWrite): Promise<void> {
    this.create({
      jobName: input.jobName,
      jobGroup: input.jobGroup,
      invokeTarget: input.invokeTarget,
      jobMessage: input.jobMessage,
      status: input.status,
      exceptionInfo: input.exceptionInfo,
      startTime: input.startTime,
      endTime: input.endTime,
      createTime: input.endTime,
    });
    await this.em.flush();
  }

  deleteByIds(jobLogIds: number[]): Promise<number> {
    if (jobLogIds.length === 0) {
      return Promise.resolve(0);
    }
    return this.nativeDelete({ jobLogId: { $in: jobLogIds } });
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
