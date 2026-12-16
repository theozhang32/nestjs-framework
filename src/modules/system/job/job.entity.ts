import { defineEntity, p } from '@mikro-orm/core';
import {
  auditedProperties,
  remarkProperties,
} from '../../../common/entities/audited.properties.js';
import { JobRepository } from './job.repository.js';

/**
 * 定时任务 — sys_job
 * 复合主键：(job_id, job_name, job_group)
 */
export const JobSchema = defineEntity({
  name: 'Job',
  tableName: 'sys_job',
  repository: () => JobRepository,
  properties: {
    jobId: p.bigint('number').primary().autoincrement(),
    jobName: p.string().length(64).primary().default(''),
    jobGroup: p.string().length(64).primary().default('DEFAULT'),
    invokeTarget: p.string().length(500),
    cronExpression: p.string().length(255).default(''),
    misfirePolicy: p.string().length(20).default('3'),
    concurrent: p.string().length(1).default('1').columnType('char(1)'),
    status: p.string().length(1).default('0').columnType('char(1)'),
    ...auditedProperties,
    ...remarkProperties,
  },
});

export class Job extends JobSchema.class {
  isRunning(): boolean {
    return this.status === '0';
  }

  allowsConcurrent(): boolean {
    return this.concurrent === '0';
  }
}

JobSchema.setClass(Job);
