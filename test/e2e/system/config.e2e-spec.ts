import {
  closeTestApp,
  createTestApp,
  type TestApp,
} from '../../helpers/create-test-app.js';
import { seedSystem, type SystemSeed } from '../../helpers/seed-system.js';

describe('System Config (e2e)', () => {
  let ctx: TestApp;
  let seed: SystemSeed;

  beforeAll(async () => {
    ctx = await createTestApp({ refreshSchema: true });
    seed = await seedSystem(ctx.orm.em.fork());
  }, 60_000);

  afterAll(async () => {
    await closeTestApp(ctx);
  });

  it('新增参数后可按键名读取，修改后缓存刷新生效', async () => {
    const created = await ctx.injectAs(seed.admin.userId, {
      method: 'POST',
      url: '/system/config',
      headers: { 'content-type': 'application/json' },
      payload: {
        configName: '站点标题',
        configKey: 'sys.index.title',
        configValue: 'Nest Admin',
        configType: 'N',
        remark: 'e2e',
      },
    });
    expect(JSON.parse(created.body).code).toBe(0);

    const byKey = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/system/config/configKey/sys.index.title',
    });
    expect(JSON.parse(byKey.body)).toMatchObject({
      code: 0,
      data: 'Nest Admin',
    });

    const list = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/system/config/list?configKey=sys.index.title&pageNum=1&pageSize=10',
    });
    const row = JSON.parse(list.body).rows[0] as {
      configId: number;
      configValue: string;
    };
    expect(row.configValue).toBe('Nest Admin');

    const updated = await ctx.injectAs(seed.admin.userId, {
      method: 'PUT',
      url: '/system/config',
      headers: { 'content-type': 'application/json' },
      payload: {
        configId: row.configId,
        configName: '站点标题',
        configKey: 'sys.index.title',
        configValue: 'Nest Admin Pro',
        configType: 'N',
        remark: 'e2e',
      },
    });
    expect(JSON.parse(updated.body).code).toBe(0);

    const after = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/system/config/configKey/sys.index.title',
    });
    expect(JSON.parse(after.body).data).toBe('Nest Admin Pro');

    const refreshed = await ctx.injectAs(seed.admin.userId, {
      method: 'DELETE',
      url: '/system/config/refreshCache',
    });
    expect(JSON.parse(refreshed.body).code).toBe(0);

    const removed = await ctx.injectAs(seed.admin.userId, {
      method: 'DELETE',
      url: `/system/config/${row.configId}`,
    });
    expect(JSON.parse(removed.body).code).toBe(0);
  });

  it('系统内置参数不可删除', async () => {
    const created = await ctx.injectAs(seed.admin.userId, {
      method: 'POST',
      url: '/system/config',
      headers: { 'content-type': 'application/json' },
      payload: {
        configName: '内置皮肤',
        configKey: 'sys.index.skinName',
        configValue: 'skin-blue',
        configType: 'Y',
      },
    });
    expect(JSON.parse(created.body).code).toBe(0);

    const list = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/system/config/list?configKey=sys.index.skinName&pageNum=1&pageSize=10',
    });
    const configId = JSON.parse(list.body).rows[0].configId as number;

    const blocked = await ctx.injectAs(seed.admin.userId, {
      method: 'DELETE',
      url: `/system/config/${configId}`,
    });
    const body = JSON.parse(blocked.body);
    expect(body.code).not.toBe(0);
    expect(body.msg).toMatch(/内置|不允许/);
  });

  it('重复键名拒绝新增', async () => {
    await ctx.injectAs(seed.admin.userId, {
      method: 'POST',
      url: '/system/config',
      headers: { 'content-type': 'application/json' },
      payload: {
        configName: '注册开关',
        configKey: 'sys.account.registerUser',
        configValue: 'false',
        configType: 'N',
      },
    });

    const duplicate = await ctx.injectAs(seed.admin.userId, {
      method: 'POST',
      url: '/system/config',
      headers: { 'content-type': 'application/json' },
      payload: {
        configName: '注册开关2',
        configKey: 'sys.account.registerUser',
        configValue: 'true',
        configType: 'N',
      },
    });
    const body = JSON.parse(duplicate.body);
    expect(body.code).not.toBe(0);
    expect(body.msg).toContain('已存在');
  });
});
