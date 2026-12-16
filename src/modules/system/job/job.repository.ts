import { FilterQuery } from '@mikro-orm/core';
import { EntityRepository } from '@mikro-orm/mysql';
import { likeContains } from '../../../common/orm/like.js';
import { resolveOrder } from '../../../common/orm/order.js';
import { Job } from './job.entity.js';
import { JobListQuery } from './job.schemas.js';

const JOB_ORDER = [
  'jobId',
  'jobName',
  'jobGroup',
  'status',
  'createTime',
] as const;

export type JobWrite = {
  jobName: string;
  jobGroup: string;
  invokeTarget: string;
  cronExpression: string;
  misfirePolicy: string;
  concurrent: string;
  status: string;
  remark: string | null;
  operatorName: string;
};

export class JobRepository extends EntityRepository<Job> {
  findPage(query: JobListQuery): Promise<[Job[], number]> {
    const where: FilterQuery<Job> = {
      ...(query.jobName
        ? { jobName: { $like: likeContains(query.jobName) } }
        : {}),
      ...(query.jobGroup ? { jobGroup: query.jobGroup } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.invokeTarget
        ? { invokeTarget: { $like: likeContains(query.invokeTarget) } }
        : {}),
    };
    return this.findAndCount(where, {
      limit: query.pageSize,
      offset: (query.pageNum - 1) * query.pageSize,
      orderBy: resolveOrder(query.orderByColumn, query.isAsc, JOB_ORDER, {
        jobId: 'asc',
      }),
    });
  }

  listAll(): Promise<Job[]> {
    return this.findAll({ orderBy: { jobId: 'asc' } });
  }

  findById(jobId: number): Promise<Job | null> {
    return this.findOne({ jobId });
  }

  async add(input: JobWrite): Promise<Job> {
    const job = this.create({
      jobName: input.jobName,
      jobGroup: input.jobGroup,
      invokeTarget: input.invokeTarget,
      cronExpression: input.cronExpression,
      misfirePolicy: input.misfirePolicy,
      concurrent: input.concurrent,
      status: input.status,
      createBy: input.operatorName,
      createTime: new Date(),
      updateBy: '',
      remark: input.remark,
    });
    await this.em.flush();
    return job;
  }

  /**
   * job_name / job_group 属于复合主键。nativeUpdate 直接改列，
   * 随后清掉身份映射，避免同一次请求再读到旧主键上的实体。
   */
  async update(jobId: number, input: JobWrite): Promise<Job | null> {
    const affected = await this.nativeUpdate(
      { jobId },
      {
        jobName: input.jobName,
        jobGroup: input.jobGroup,
        invokeTarget: input.invokeTarget,
        cronExpression: input.cronExpression,
        misfirePolicy: input.misfirePolicy,
        concurrent: input.concurrent,
        status: input.status,
        remark: input.remark,
        updateBy: input.operatorName,
        updateTime: new Date(),
      },
    );
    if (affected === 0) {
      return null;
    }
    this.em.clear();
    return this.findById(jobId);
  }

  async updateStatus(
    job: Job,
    status: string,
    operatorName: string,
  ): Promise<Job> {
    job.status = status;
    job.updateBy = operatorName;
    job.updateTime = new Date();
    await this.em.flush();
    return job;
  }

  deleteById(jobId: number): Promise<number> {
    return this.nativeDelete({ jobId });
  }
}
