import { Injectable } from '@nestjs/common';
import { Job } from './job.entity.js';
import { JobLogRepository } from './job-log.repository.js';
import { JobTaskRegistry } from './job-task.registry.js';

const LOG_STATUS_SUCCESS = '0';
const LOG_STATUS_FAIL = '1';

@Injectable()
export class JobRunner {
  private readonly running = new Set<number>();

  constructor(
    private readonly tasks: JobTaskRegistry,
    private readonly logs: JobLogRepository,
  ) {}

  /**
   * `concurrent = 1` 时，这个任务还在跑就丢掉本次触发，不写失败日志。
   * 允许并发（`0`）时重叠执行。
   */
  async execute(job: Job): Promise<void> {
    if (!job.allowsConcurrent()) {
      if (this.running.has(job.jobId)) {
        return;
      }
      this.running.add(job.jobId);
    }
    const startTime = new Date();
    try {
      await this.tasks.invoke(job.invokeTarget);
      await this.write(job, startTime, null);
    } catch (error) {
      await this.write(job, startTime, error);
    } finally {
      this.running.delete(job.jobId);
    }
  }

  private async write(
    job: Job,
    startTime: Date,
    error: unknown,
  ): Promise<void> {
    const endTime = new Date();
    const cost = endTime.getTime() - startTime.getTime();
    await this.logs.add({
      jobName: job.jobName,
      jobGroup: job.jobGroup,
      invokeTarget: job.invokeTarget,
      jobMessage: `${job.jobName} 总共耗时：${cost}毫秒`.slice(0, 500),
      status: error == null ? LOG_STATUS_SUCCESS : LOG_STATUS_FAIL,
      exceptionInfo: error == null ? '' : errorText(error).slice(0, 2000),
      startTime,
      endTime,
    });
  }
}

function errorText(error: unknown): string {
  if (error instanceof Error) {
    return error.stack ?? error.message;
  }
  return String(error);
}
