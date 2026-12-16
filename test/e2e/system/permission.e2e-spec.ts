import {
  closeTestApp,
  createTestApp,
  type TestApp,
} from '../../helpers/create-test-app.js';
import { seedSystem, type SystemSeed } from '../../helpers/seed-system.js';

describe('System Permission (e2e)', () => {
  let ctx: TestApp;
  let seed: SystemSeed;

  beforeAll(async () => {
    ctx = await createTestApp({ refreshSchema: true });
    seed = await seedSystem(ctx.orm.em.fork());
  }, 60_000);

  afterAll(async () => {
    await closeTestApp(ctx);
  });

  it('列表返回已种子权限', async () => {
    const result = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/system/permission/list',
    });
    expect(result.statusCode).toBe(200);
    const body = JSON.parse(result.body);
    expect(body.code).toBe(0);
    expect(body.data.map((row: { code: string }) => row.code)).toEqual(
      expect.arrayContaining(['system:user:list', 'system:user:add']),
    );
  });

  it('用户权限码：超管展开全部启用码', async () => {
    const result = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: `/system/permission/user/${seed.admin.userId}`,
    });
    expect(result.statusCode).toBe(200);
    const body = JSON.parse(result.body);
    expect(body.code).toBe(0);
    expect(body.data).toEqual(
      expect.arrayContaining(['system:user:list', 'system:user:add']),
    );
  });

  it('用户权限码：普通角色只拿挂载码', async () => {
    const result = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: `/system/permission/user/${seed.commonUser.userId}`,
    });
    const body = JSON.parse(result.body);
    expect(body.code).toBe(0);
    expect(body.data).toEqual(['system:user:list']);
  });

  it('新增重复权限码返回业务错误', async () => {
    const result = await ctx.injectAs(seed.admin.userId, {
      method: 'POST',
      url: '/system/permission',
      headers: { 'content-type': 'application/json' },
      payload: {
        code: 'system:user:list',
        name: '重复',
        status: '0',
      },
    });
    const body = JSON.parse(result.body);
    expect(result.statusCode).toBe(200);
    expect(body.code).not.toBe(0);
    expect(body.msg).toContain('已存在');
  });

  it('新增权限后可查询详情', async () => {
    const created = await ctx.injectAs(seed.admin.userId, {
      method: 'POST',
      url: '/system/permission',
      headers: { 'content-type': 'application/json' },
      payload: {
        code: 'system:role:list',
        name: '角色查询',
        status: '0',
      },
    });
    expect(JSON.parse(created.body).code).toBe(0);

    const list = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/system/permission/list?code=system:role:list',
    });
    const body = JSON.parse(list.body);
    expect(body.data).toHaveLength(1);
    expect(body.data[0].name).toBe('角色查询');
  });
});
