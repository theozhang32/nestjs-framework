import {
  closeTestApp,
  createTestApp,
  type TestApp,
} from '../../helpers/create-test-app.js';
import { seedSystem, type SystemSeed } from '../../helpers/seed-system.js';

describe('System Dict (e2e)', () => {
  let ctx: TestApp;
  let seed: SystemSeed;

  beforeAll(async () => {
    ctx = await createTestApp({ refreshSchema: true });
    seed = await seedSystem(ctx.orm.em.fork());
  }, 60_000);

  afterAll(async () => {
    await closeTestApp(ctx);
  });

  it('字典类型与字典数据完整增删改查', async () => {
    const typeCreated = await ctx.injectAs(seed.admin.userId, {
      method: 'POST',
      url: '/system/dict/type',
      headers: { 'content-type': 'application/json' },
      payload: {
        dictName: '用户性别',
        dictType: 'sys_user_sex',
        status: '0',
        remark: 'e2e',
      },
    });
    expect(JSON.parse(typeCreated.body).code).toBe(0);

    const typeList = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/system/dict/type/list?dictType=sys_user_sex&pageNum=1&pageSize=10',
    });
    const dictType = JSON.parse(typeList.body).rows[0] as {
      dictId: number;
      dictName: string;
    };
    expect(dictType.dictName).toBe('用户性别');

    const male = await ctx.injectAs(seed.admin.userId, {
      method: 'POST',
      url: '/system/dict/data',
      headers: { 'content-type': 'application/json' },
      payload: {
        dictSort: 1,
        dictLabel: '男',
        dictValue: '0',
        dictType: 'sys_user_sex',
        listClass: 'default',
        isDefault: 'Y',
        status: '0',
      },
    });
    expect(JSON.parse(male.body).code).toBe(0);

    const female = await ctx.injectAs(seed.admin.userId, {
      method: 'POST',
      url: '/system/dict/data',
      headers: { 'content-type': 'application/json' },
      payload: {
        dictSort: 2,
        dictLabel: '女',
        dictValue: '1',
        dictType: 'sys_user_sex',
        listClass: 'default',
        isDefault: 'N',
        status: '0',
      },
    });
    expect(JSON.parse(female.body).code).toBe(0);

    const byType = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/system/dict/data/type/sys_user_sex',
    });
    const byTypeBody = JSON.parse(byType.body);
    expect(byTypeBody.code).toBe(0);
    expect(byTypeBody.data.map((row: { dictLabel: string }) => row.dictLabel)).toEqual(
      expect.arrayContaining(['男', '女']),
    );

    const dataList = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/system/dict/data/list?dictType=sys_user_sex&pageNum=1&pageSize=10',
    });
    const dataRows = JSON.parse(dataList.body).rows as Array<{
      dictCode: number;
      dictLabel: string;
    }>;
    expect(dataRows.length).toBeGreaterThanOrEqual(2);
    const maleRow = dataRows.find((row) => row.dictLabel === '男')!;

    const dataUpdated = await ctx.injectAs(seed.admin.userId, {
      method: 'PUT',
      url: '/system/dict/data',
      headers: { 'content-type': 'application/json' },
      payload: {
        dictCode: maleRow.dictCode,
        dictSort: 1,
        dictLabel: '男性',
        dictValue: '0',
        dictType: 'sys_user_sex',
        listClass: 'primary',
        isDefault: 'Y',
        status: '0',
      },
    });
    expect(JSON.parse(dataUpdated.body).code).toBe(0);

    const options = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/system/dict/type/optionselect',
    });
    expect(JSON.parse(options.body).code).toBe(0);

    const typeBlocked = await ctx.injectAs(seed.admin.userId, {
      method: 'DELETE',
      url: `/system/dict/type/${dictType.dictId}`,
    });
    const blockedBody = JSON.parse(typeBlocked.body);
    expect(blockedBody.code).not.toBe(0);
    expect(blockedBody.msg).toMatch(/已分配|存在/);

    const dataRemoved = await ctx.injectAs(seed.admin.userId, {
      method: 'DELETE',
      url: `/system/dict/data/${dataRows.map((row) => row.dictCode).join(',')}`,
    });
    expect(JSON.parse(dataRemoved.body).code).toBe(0);

    const typeRemoved = await ctx.injectAs(seed.admin.userId, {
      method: 'DELETE',
      url: `/system/dict/type/${dictType.dictId}`,
    });
    expect(JSON.parse(typeRemoved.body).code).toBe(0);

    const refreshed = await ctx.injectAs(seed.admin.userId, {
      method: 'DELETE',
      url: '/system/dict/type/refreshCache',
    });
    expect(JSON.parse(refreshed.body).code).toBe(0);
  });
});
