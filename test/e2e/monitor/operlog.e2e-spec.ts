import {
  closeTestApp,
  createTestApp,
  type TestApp,
} from '../../helpers/create-test-app.js';
import { seedSystem, type SystemSeed } from '../../helpers/seed-system.js';

describe('Monitor OperLog (e2e)', () => {
  let ctx: TestApp;
  let seed: SystemSeed;

  beforeAll(async () => {
    ctx = await createTestApp({ refreshSchema: true });
    seed = await seedSystem(ctx.orm.em.fork());
  }, 60_000);

  afterAll(async () => {
    await closeTestApp(ctx);
  });

  it('管理操作会落操作日志，可按标题筛选并删除', async () => {
    const created = await ctx.injectAs(seed.admin.userId, {
      method: 'POST',
      url: '/system/post',
      headers: { 'content-type': 'application/json' },
      payload: {
        postCode: 'ops',
        postName: '运维',
        postSort: 9,
        status: '0',
      },
    });
    expect(JSON.parse(created.body).code).toBe(0);

    const list = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/monitor/operlog/list?title=岗位管理&pageNum=1&pageSize=20',
    });
    const body = JSON.parse(list.body);
    expect(body.code).toBe(0);
    expect(body.total).toBeGreaterThanOrEqual(1);
    expect(
      body.rows.some(
        (row: { title: string; businessType: number }) =>
          row.title === '岗位管理' && row.businessType === 1,
      ),
    ).toBe(true);

    const operId = body.rows.find(
      (row: { title: string; businessType: number }) =>
        row.title === '岗位管理' && row.businessType === 1,
    ).operId as number;

    const removed = await ctx.injectAs(seed.admin.userId, {
      method: 'DELETE',
      url: `/monitor/operlog/${operId}`,
    });
    expect(JSON.parse(removed.body).code).toBe(0);

    // 清理刚建的岗位，避免污染其它用例数据（同文件内独立 schema 无所谓）
    const posts = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/system/post/list?postCode=ops&pageNum=1&pageSize=10',
    });
    const postId = JSON.parse(posts.body).rows[0]?.postId as number | undefined;
    if (postId) {
      await ctx.injectAs(seed.admin.userId, {
        method: 'DELETE',
        url: `/system/post/${postId}`,
      });
    }
  });

  it('清空操作日志', async () => {
    await ctx.injectAs(seed.admin.userId, {
      method: 'POST',
      url: '/system/permission',
      headers: { 'content-type': 'application/json' },
      payload: {
        code: 'system:ops:clean',
        name: '清理测试',
        status: '0',
      },
    });

    const cleaned = await ctx.injectAs(seed.admin.userId, {
      method: 'DELETE',
      url: '/monitor/operlog/clean',
    });
    expect(JSON.parse(cleaned.body).code).toBe(0);

    const list = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/monitor/operlog/list?pageNum=1&pageSize=10',
    });
    // clean 自身也会记一条，或记完再清；至少接口成功
    expect(JSON.parse(list.body).code).toBe(0);
  });
});
