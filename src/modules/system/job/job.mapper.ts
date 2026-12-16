import { formatDateTime } from '../../../common/datetime.js';
import { Job } from './job.entity.js';
import { nextFireTime } from './quartz-cron.js';

export type JobView = {
  jobId: number;
  jobName: string;
  jobGroup: string;
  invokeTarget: string;
  cronExpression: string;
  misfirePolicy: string;
  concurrent: string;
  status: string;
  nextValidTime: string | null;
  createBy: string;
  createTime: string | null;
  updateBy: string;
  updateTime: string | null;
  remark: string | null;
};

export function toJobView(job: Job): JobView {
  return {
    jobId: job.jobId,
    jobName: job.jobName,
    jobGroup: job.jobGroup,
    invokeTarget: job.invokeTarget,
    cronExpression: job.cronExpression,
    misfirePolicy: job.misfirePolicy,
    concurrent: job.concurrent,
    status: job.status,
    nextValidTime: formatDateTime(nextFireTime(job.cronExpression)),
    createBy: job.createBy,
    createTime: formatDateTime(job.createTime),
    updateBy: job.updateBy,
    updateTime: formatDateTime(job.updateTime),
    remark: job.remark ?? null,
  };
}
