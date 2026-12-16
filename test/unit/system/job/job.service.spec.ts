import { Test } from '@nestjs/testing';
import { Job } from '../../../../src/modules/system/job/job.entity.js';
import { JobRepository } from '../../../../src/modules/system/job/job.repository.js';
import { JobRunner } from '../../../../src/modules/system/job/job.runner.js';
import { JobScheduler } from '../../../../src/modules/system/job/job.scheduler.js';
import { JobService } from '../../../../src/modules/system/job/job.service.js';
import { JobTaskRegistry } from '../../../../src/modules/system/job/job-task.registry.js';
import { RyTask } from '../../../../src/modules/system/job/ry-task.js';

function stored(overrides: Partial<Job> = {}): Job {
  const job = {
    jobId: 1,
    jobName: '演示',
    jobGroup: 'DEFAULT',
    invokeTarget: 'ryTask.ryNoParams',
    cronExpression: '0/10 * * * * ?',
    misfirePolicy: '3',
    concurrent: '1',
    status: '1',
    createBy: 'admin',
    createTime: null,
    updateBy: '',
    updateTime: null,
    remark: null,
    isRunning() {
      return this.status === '0';
    },
    allowsConcurrent() {
      return this.concurrent === '0';
    },
    ...overrides,
  };
  return job as Job;
}

describe('JobService', () => {
  const jobs = {
    findById: vi.fn(),
    findPage: vi.fn(),
    add: vi.fn(),
    update: vi.fn(),
    updateStatus: vi.fn(),
    deleteById: vi.fn(),
  };
  const scheduler = { sync: vi.fn(), unschedule: vi.fn() };
  const runner = { execute: vi.fn() };

  let service: JobService;

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        JobService,
        JobTaskRegistry,
        RyTask,
        { provide: JobRepository, useValue: jobs },
        { provide: JobScheduler, useValue: scheduler },
        { provide: JobRunner, useValue: runner },
      ],
    }).compile();
    service = module.get(JobService);
  });

  it('新增强制暂停，并拒绝非法 cron 和未注册目标', async () => {
    const created = stored();
    jobs.add.mockResolvedValue(created);
    await service.create(
      {
        jobName: '演示',
        jobGroup: 'DEFAULT',
        invokeTarget: 'ryTask.ryNoParams',
        cronExpression: '0/10 * * * * ?',
        misfirePolicy: '3',
        concurrent: '1',
      },
      'admin',
    );
    expect(jobs.add).toHaveBeenCalledWith(
      expect.objectContaining({ status: '1', operatorName: 'admin' }),
    );
    expect(scheduler.sync).toHaveBeenCalledWith(created);

    await expect(
      service.create({
        jobName: '演示',
        jobGroup: 'DEFAULT',
        invokeTarget: 'ryTask.ryNoParams',
        cronExpression: 'not-a-cron',
        misfirePolicy: '3',
        concurrent: '1',
      }),
    ).rejects.toThrow("新增任务'演示'失败，Cron表达式不正确");

    await expect(
      service.create({
        jobName: '演示',
        jobGroup: 'DEFAULT',
        invokeTarget: 'com.ruoyi.quartz.task.RyTask.ryNoParams',
        cronExpression: '0/10 * * * * ?',
        misfirePolicy: '3',
        concurrent: '1',
      }),
    ).rejects.toThrow("新增任务'演示'失败，目标字符串不在白名单内");
    expect(jobs.add).toHaveBeenCalledTimes(1);
  });

  it('暂停任务在 cron 仍有效时可以立即执行', async () => {
    jobs.findById.mockResolvedValue(stored({ status: '1' }));
    await service.run(1);
    expect(runner.execute).toHaveBeenCalledOnce();
  });

  it('任务不存在或 cron 没有下一次触发时拒绝立即执行', async () => {
    jobs.findById.mockResolvedValue(null);
    await expect(service.run(1)).rejects.toThrow('任务不存在或已过期！');

    jobs.findById.mockResolvedValue(
      stored({ cronExpression: '0 0 12 * * ? 2020' }),
    );
    await expect(service.run(1)).rejects.toThrow('任务不存在或已过期！');
    expect(runner.execute).not.toHaveBeenCalled();
  });

  it('改状态后同步调度器', async () => {
    const paused = stored({ status: '1' });
    const running = stored({ status: '0' });
    jobs.findById.mockResolvedValue(paused);
    jobs.updateStatus.mockResolvedValue(running);
    await service.changeStatus(1, '0', 'admin');
    expect(jobs.updateStatus).toHaveBeenCalledWith(paused, '0', 'admin');
    expect(scheduler.sync).toHaveBeenCalledWith(running);
  });
});
