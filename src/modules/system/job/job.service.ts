import { Injectable, StreamableFile } from '@nestjs/common';
import { excelFile, writeExcel } from '../../../common/excel/excel.js';
import { BizException } from '../../../common/errors/biz.exception.js';
import { inspectInvokeTarget, invokeTargetMessage } from './invoke-target.js';
import { jobExportColumns } from './job.excel.js';
import { toJobView, type JobView } from './job.mapper.js';
import { JobRepository } from './job.repository.js';
import { JobRunner } from './job.runner.js';
import { JobScheduler } from './job.scheduler.js';
import { CreateJob, JobListQuery, UpdateJob } from './job.schemas.js';
import { JobTaskRegistry } from './job-task.registry.js';
import { cronErrorMessage, nextFireTime } from './quartz-cron.js';

const EXPORT_PAGE_SIZE = 10_000;
const JOB_STATUS_PAUSE = '1';

@Injectable()
export class JobService {
  constructor(
    private readonly jobs: JobRepository,
    private readonly scheduler: JobScheduler,
    private readonly runner: JobRunner,
    private readonly tasks: JobTaskRegistry,
  ) {}

  /** 分页查询定时任务。 */
  async list(query: JobListQuery) {
    const [rows, total] = await this.jobs.findPage(query);
    return { rows: rows.map(toJobView), total };
  }

  /** 导出定时任务。 */
  async export(query: JobListQuery): Promise<StreamableFile> {
    const [rows] = await this.jobs.findPage({
      ...query,
      pageNum: 1,
      pageSize: EXPORT_PAGE_SIZE,
    });
    const buffer = await writeExcel(
      '定时任务',
      jobExportColumns,
      rows.map(toJobView),
    );
    return excelFile(buffer, '定时任务.xlsx');
  }

  /** 查询定时任务详情。 */
  async findOne(jobId: number): Promise<JobView> {
    return toJobView(await this.require(jobId));
  }

  /** 新增定时任务。 */
  async create(input: CreateJob, operatorName = ''): Promise<void> {
    this.assertJob(input, '新增');
    const job = await this.jobs.add({
      jobName: input.jobName,
      jobGroup: input.jobGroup,
      invokeTarget: input.invokeTarget,
      cronExpression: input.cronExpression,
      misfirePolicy: input.misfirePolicy,
      concurrent: input.concurrent,
      status: JOB_STATUS_PAUSE,
      remark: input.remark ?? null,
      operatorName,
    });
    this.scheduler.sync(job);
  }

  /** 修改定时任务。 */
  async update(input: UpdateJob, operatorName = ''): Promise<void> {
    this.assertJob(input, '修改');
    await this.require(input.jobId);
    const job = await this.jobs.update(input.jobId, {
      jobName: input.jobName,
      jobGroup: input.jobGroup,
      invokeTarget: input.invokeTarget,
      cronExpression: input.cronExpression,
      misfirePolicy: input.misfirePolicy,
      concurrent: input.concurrent,
      status: input.status,
      remark: input.remark ?? null,
      operatorName,
    });
    if (!job) {
      throw new BizException('任务不存在', 404);
    }
    this.scheduler.sync(job);
  }

  /** 修改任务状态。 */
  async changeStatus(
    jobId: number,
    status: '0' | '1',
    operatorName = '',
  ): Promise<void> {
    const job = await this.require(jobId);
    const updated = await this.jobs.updateStatus(job, status, operatorName);
    this.scheduler.sync(updated);
  }

  /** 立即执行一次。 */
  async run(jobId: number): Promise<void> {
    const job = await this.jobs.findById(jobId);
    if (!job || !nextFireTime(job.cronExpression)) {
      throw new BizException('任务不存在或已过期！');
    }
    await this.runner.execute(job);
  }

  /** 删除定时任务。 */
  async remove(jobIds: number[]): Promise<void> {
    for (const jobId of jobIds) {
      await this.require(jobId);
    }
    for (const jobId of jobIds) {
      await this.jobs.deleteById(jobId);
      this.scheduler.unschedule(jobId);
    }
  }

  private async require(jobId: number) {
    const job = await this.jobs.findById(jobId);
    if (!job) {
      throw new BizException('任务不存在', 404);
    }
    return job;
  }

  private assertJob(
    input: { jobName: string; invokeTarget: string; cronExpression: string },
    action: '新增' | '修改',
  ) {
    if (!nextFireTime(input.cronExpression)) {
      throw new BizException(cronErrorMessage(action, input.jobName));
    }
    const issue = inspectInvokeTarget(input.invokeTarget, this.tasks.names);
    if (issue) {
      throw new BizException(invokeTargetMessage(action, input.jobName, issue));
    }
  }
}
