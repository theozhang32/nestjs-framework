import { MikroORM } from '@mikro-orm/core';
import { SchedulerRegistry } from '@nestjs/schedule';
import { Test } from '@nestjs/testing';
import { CronJob } from 'cron';
import { Job } from '../../../../src/modules/system/job/job.entity.js';
import { JobRepository } from '../../../../src/modules/system/job/job.repository.js';
import { JobRunner } from '../../../../src/modules/system/job/job.runner.js';
import { JobScheduler } from '../../../../src/modules/system/job/job.scheduler.js';

function stored(status: '0' | '1', cronExpression = '0/10 * * * * ?'): Job {
  return {
    jobId: 1,
    jobName: '演示',
    jobGroup: 'DEFAULT',
    invokeTarget: 'ryTask.ryNoParams',
    cronExpression,
    status,
    isRunning() {
      return this.status === '0';
    },
  } as Job;
}

describe('JobScheduler', () => {
  const cronJobs = new Map<string, CronJob>();
  const registry = {
    doesExist: (_type: string, name: string) => cronJobs.has(name),
    addCronJob: (name: string, job: CronJob) => {
      cronJobs.set(name, job);
    },
    deleteCronJob: (name: string) => {
      const job = cronJobs.get(name);
      void job?.stop();
      cronJobs.delete(name);
    },
  };
  const jobs = { listAll: vi.fn(), findById: vi.fn() };
  const runner = { execute: vi.fn() };

  let scheduler: JobScheduler;

  beforeEach(async () => {
    cronJobs.clear();
    const module = await Test.createTestingModule({
      providers: [
        JobScheduler,
        { provide: MikroORM, useValue: { em: {} } },
        { provide: SchedulerRegistry, useValue: registry },
        { provide: JobRepository, useValue: jobs },
        { provide: JobRunner, useValue: runner },
      ],
    }).compile();
    scheduler = module.get(JobScheduler);
  });

  afterEach(() => {
    for (const job of cronJobs.values()) {
      void job.stop();
    }
    cronJobs.clear();
  });

  it('只把正常状态且 cron 可翻译的任务挂上', () => {
    scheduler.sync(stored('1'));
    expect(cronJobs.size).toBe(0);

    scheduler.sync(stored('0', 'not-a-cron'));
    expect(cronJobs.size).toBe(0);

    scheduler.sync(stored('0'));
    expect(cronJobs.has('sys-job:1')).toBe(true);

    scheduler.sync(stored('1'));
    expect(cronJobs.has('sys-job:1')).toBe(false);
  });
});
