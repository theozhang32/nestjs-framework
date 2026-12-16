import { defineEntity, p } from '@mikro-orm/core';
import { JobLogRepository } from './job-log.repository.js';

/** 定时任务调度日志 — sys_job_log */
export const JobLogSchema = defineEntity({
  name: 'JobLog',
  tableName: 'sys_job_log',
  repository: () => JobLogRepository,
  properties: {
    jobLogId: p.bigint('number').primary().autoincrement(),
    jobName: p.string().length(64),
    jobGroup: p.string().length(64),
    invokeTarget: p.string().length(500),
    jobMessage: p.string().length(500).nullable(),
    status: p.string().length(1).default('0').columnType('char(1)'),
    exceptionInfo: p.string().length(2000).default(''),
    startTime: p.datetime().nullable(),
    endTime: p.datetime().nullable(),
    createTime: p.datetime().nullable(),
  },
});

export class JobLog extends JobLogSchema.class {
  isSuccess(): boolean {
    return this.status === '0';
  }
}

JobLogSchema.setClass(JobLog);
