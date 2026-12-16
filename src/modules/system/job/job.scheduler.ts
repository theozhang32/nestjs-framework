import { MikroORM, RequestContext } from '@mikro-orm/core';
import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { SchedulerRegistry } from '@nestjs/schedule';
import { CronJob } from 'cron';
import { Job } from './job.entity.js';
import { JobRepository } from './job.repository.js';
import { JobRunner } from './job.runner.js';
import { toStandardCron } from './quartz-cron.js';

function cronJobName(jobId: number): string {
  return `sys-job:${jobId}`;
}

/**
 * 进程内动态 cron。misfire 只落在 sys_job 上，停机期间错过的触发不补跑。
 * 多实例时每个进程都会挂自己的 cron。
 */
@Injectable()
export class JobScheduler implements OnApplicationBootstrap {
  private readonly logger = new Logger(JobScheduler.name);

  constructor(
    private readonly orm: MikroORM,
    private readonly registry: SchedulerRegistry,
    private readonly jobs: JobRepository,
    private readonly runner: JobRunner,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await RequestContext.create(this.orm.em, async () => {
      const jobs = await this.jobs.listAll();
      for (const job of jobs) {
        this.sync(job);
      }
    });
  }

  sync(job: Job): void {
    this.unschedule(job.jobId);
    if (job.isRunning()) {
      this.schedule(job);
    }
  }

  unschedule(jobId: number): void {
    const name = cronJobName(jobId);
    if (!this.registry.doesExist('cron', name)) {
      return;
    }
    this.registry.deleteCronJob(name);
  }

  private schedule(job: Job): void {
    const cron = toStandardCron(job.cronExpression);
    if (!cron) {
      this.logger.warn(
        `任务 ${job.jobId}「${job.jobName}」的 Cron 无法调度: ${job.cronExpression}`,
      );
      return;
    }
    const cronJob = CronJob.from({
      cronTime: cron,
      onTick: () => this.tick(job.jobId),
      start: false,
      unrefTimeout: true,
      errorHandler: (error: unknown) => {
        this.logger.error(`任务 ${job.jobId}「${job.jobName}」执行失败`, error);
      },
    });
    this.registry.addCronJob(cronJobName(job.jobId), cronJob);
    cronJob.start();
  }

  private tick(jobId: number): Promise<void> {
    return RequestContext.create(this.orm.em, async () => {
      const job = await this.jobs.findById(jobId);
      if (!job?.isRunning()) {
        return;
      }
      await this.runner.execute(job);
    });
  }
}
