import {
  closeTestApp,
  createTestApp,
  type TestApp,
} from '../../helpers/create-test-app.js';
import { seedSystem, type SystemSeed } from '../../helpers/seed-system.js';

describe('Monitor Online (e2e)', () => {
  let ctx: TestApp;
  let seed: SystemSeed;

  beforeAll(async () => {
    ctx = await createTestApp({ refreshSchema: true });
    seed = await seedSystem(ctx.orm.em.fork());
  }, 60_000);

  afterAll(async () => {
    await closeTestApp(ctx);
  });

  it('登录会话会出现在在线列表，强退后鉴权失败', async () => {
    const headers = await ctx.authHeader(seed.admin.userId, {
      userName: 'admin',
      deptName: '测试总部',
    });

    const list = await ctx.app.inject({
      method: 'GET',
      url: '/monitor/online/list',
      headers,
    });
    const listBody = JSON.parse(list.body);
    expect(listBody.code).toBe(0);
    expect(listBody.total).toBeGreaterThanOrEqual(1);
    expect(
      listBody.rows.some((row: { userName: string }) => row.userName === 'admin'),
    ).toBe(true);

    const tokenId = listBody.rows.find(
      (row: { userName: string }) => row.userName === 'admin',
    ).tokenId as string;

    const kicked = await ctx.app.inject({
      method: 'DELETE',
      url: `/monitor/online/${tokenId}`,
      headers,
    });
    expect(JSON.parse(kicked.body).code).toBe(0);

    // 原 token 会话已删；HTTP 仍 200，body.code = 401
    const after = await ctx.app.inject({
      method: 'GET',
      url: '/getInfo',
      headers,
    });
    expect(after.statusCode).toBe(200);
    expect(JSON.parse(after.body).code).toBe(401);
  });

  it('可按用户名过滤在线用户', async () => {
    await ctx.authHeader(seed.admin.userId, {
      userName: 'admin',
      deptName: '测试总部',
    });
    await ctx.authHeader(seed.commonUser.userId, {
      userName: 'ry',
      deptName: '测试总部',
    });

    const result = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/monitor/online/list?userName=ry',
    });
    const body = JSON.parse(result.body);
    expect(body.code).toBe(0);
    expect(body.rows.every((row: { userName: string }) => row.userName === 'ry')).toBe(
      true,
    );
  });
});
