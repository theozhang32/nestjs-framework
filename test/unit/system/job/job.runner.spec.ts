import { Test } from '@nestjs/testing';
import { Job } from '../../../../src/modules/system/job/job.entity.js';
import { JobLogRepository } from '../../../../src/modules/system/job/job-log.repository.js';
import { JobRunner } from '../../../../src/modules/system/job/job.runner.js';
import { JobTaskRegistry } from '../../../../src/modules/system/job/job-task.registry.js';

function job(concurrent: '0' | '1'): Job {
  return {
    jobId: 7,
    jobName: '演示',
    jobGroup: 'DEFAULT',
    invokeTarget: 'ryTask.ryNoParams',
    concurrent,
    allowsConcurrent() {
      return this.concurrent === '0';
    },
  } as Job;
}

describe('JobRunner', () => {
  const tasks = { invoke: vi.fn() };
  const logs = { add: vi.fn() };
  let runner: JobRunner;

  beforeEach(async () => {
    vi.resetAllMocks();
    logs.add.mockResolvedValue(undefined);
    const module = await Test.createTestingModule({
      providers: [
        JobRunner,
        { provide: JobTaskRegistry, useValue: tasks },
        { provide: JobLogRepository, useValue: logs },
      ],
    }).compile();
    runner = module.get(JobRunner);
  });

  it('成功时写入耗时和正常状态', async () => {
    tasks.invoke.mockResolvedValue(undefined);
    await runner.execute(job('1'));
    expect(logs.add).toHaveBeenCalledWith(
      expect.objectContaining({
        jobName: '演示',
        status: '0',
        exceptionInfo: '',
        jobMessage: expect.stringMatching(/^演示 总共耗时：\d+毫秒$/),
      }),
    );
  });

  it('调用失败时记失败日志', async () => {
    tasks.invoke.mockRejectedValue(new Error('boom'));
    await runner.execute(job('1'));
    expect(logs.add).toHaveBeenCalledWith(
      expect.objectContaining({
        status: '1',
        exceptionInfo: expect.stringContaining('boom'),
      }),
    );
  });

  it('禁止并发时跳过重叠执行', async () => {
    let release: (() => void) | undefined;
    tasks.invoke.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          release = resolve;
        }),
    );
    const first = runner.execute(job('1'));
    const second = runner.execute(job('1'));
    expect(tasks.invoke).toHaveBeenCalledTimes(1);
    release?.();
    await Promise.all([first, second]);
    expect(logs.add).toHaveBeenCalledTimes(1);
  });

  it('允许并发时两次都会执行', async () => {
    tasks.invoke.mockResolvedValue(undefined);
    await Promise.all([runner.execute(job('0')), runner.execute(job('0'))]);
    expect(tasks.invoke).toHaveBeenCalledTimes(2);
  });
});
