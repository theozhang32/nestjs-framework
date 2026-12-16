import {
  closeTestApp,
  createTestApp,
  type TestApp,
} from '../../helpers/create-test-app.js';
import { seedSystem, type SystemSeed } from '../../helpers/seed-system.js';

describe('Monitor Job (e2e)', () => {
  let ctx: TestApp;
  let seed: SystemSeed;

  beforeAll(async () => {
    ctx = await createTestApp({ refreshSchema: true });
    seed = await seedSystem(ctx.orm.em.fork());
  }, 60_000);

  afterAll(async () => {
    await closeTestApp(ctx);
  });

  it('新增暂停任务、立即执行一次并查看调度日志', async () => {
    const created = await ctx.injectAs(seed.admin.userId, {
      method: 'POST',
      url: '/monitor/job',
      headers: { 'content-type': 'application/json' },
      payload: {
        jobName: 'e2e无参任务',
        jobGroup: 'DEFAULT',
        invokeTarget: 'ryTask.ryNoParams',
        cronExpression: '0 0 2 1 * ?',
        misfirePolicy: '3',
        concurrent: '1',
        remark: 'e2e',
      },
    });
    expect(JSON.parse(created.body).code).toBe(0);

    const list = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/monitor/job/list?jobName=e2e无参&pageNum=1&pageSize=10',
    });
    const listBody = JSON.parse(list.body);
    expect(listBody.code).toBe(0);
    expect(listBody.rows).toHaveLength(1);
    const job = listBody.rows[0] as {
      jobId: number;
      status: string;
      invokeTarget: string;
    };
    expect(job.status).toBe('1');
    expect(job.invokeTarget).toBe('ryTask.ryNoParams');

    const detail = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: `/monitor/job/${job.jobId}`,
    });
    expect(JSON.parse(detail.body).data.jobName).toBe('e2e无参任务');

    const ran = await ctx.injectAs(seed.admin.userId, {
      method: 'PUT',
      url: '/monitor/job/run',
      headers: { 'content-type': 'application/json' },
      payload: { jobId: job.jobId },
    });
    expect(JSON.parse(ran.body).code).toBe(0);

    const logs = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/monitor/jobLog/list?jobName=e2e无参&pageNum=1&pageSize=10',
    });
    const logBody = JSON.parse(logs.body);
    expect(logBody.code).toBe(0);
    expect(logBody.total).toBeGreaterThanOrEqual(1);
    expect(logBody.rows[0].status).toBe('0');

    const statusChanged = await ctx.injectAs(seed.admin.userId, {
      method: 'PUT',
      url: '/monitor/job/changeStatus',
      headers: { 'content-type': 'application/json' },
      payload: { jobId: job.jobId, status: '0' },
    });
    expect(JSON.parse(statusChanged.body).code).toBe(0);

    // 立刻再暂停，避免定时调度干扰其它用例
    await ctx.injectAs(seed.admin.userId, {
      method: 'PUT',
      url: '/monitor/job/changeStatus',
      headers: { 'content-type': 'application/json' },
      payload: { jobId: job.jobId, status: '1' },
    });

    const badTarget = await ctx.injectAs(seed.admin.userId, {
      method: 'POST',
      url: '/monitor/job',
      headers: { 'content-type': 'application/json' },
      payload: {
        jobName: '坏目标',
        jobGroup: 'DEFAULT',
        invokeTarget: 'unknownTask.nope',
        cronExpression: '0 0 2 1 * ?',
        misfirePolicy: '3',
        concurrent: '1',
      },
    });
    expect(JSON.parse(badTarget.body).code).not.toBe(0);

    const removed = await ctx.injectAs(seed.admin.userId, {
      method: 'DELETE',
      url: `/monitor/job/${job.jobId}`,
    });
    expect(JSON.parse(removed.body).code).toBe(0);

    const cleaned = await ctx.injectAs(seed.admin.userId, {
      method: 'DELETE',
      url: '/monitor/jobLog/clean',
    });
    expect(JSON.parse(cleaned.body).code).toBe(0);
  });
});
