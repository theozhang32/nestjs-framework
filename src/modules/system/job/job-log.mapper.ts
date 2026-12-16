import { formatDateTime } from '../../../common/datetime.js';
import { JobLog } from './job-log.entity.js';

export type JobLogView = {
  jobLogId: number;
  jobName: string;
  jobGroup: string;
  invokeTarget: string;
  jobMessage: string | null;
  status: string;
  exceptionInfo: string;
  startTime: string | null;
  endTime: string | null;
  createTime: string | null;
};

export function toJobLogView(log: JobLog): JobLogView {
  return {
    jobLogId: log.jobLogId,
    jobName: log.jobName,
    jobGroup: log.jobGroup,
    invokeTarget: log.invokeTarget,
    jobMessage: log.jobMessage ?? null,
    status: log.status,
    exceptionInfo: log.exceptionInfo,
    startTime: formatDateTime(log.startTime),
    endTime: formatDateTime(log.endTime),
    createTime: formatDateTime(log.createTime),
  };
}
