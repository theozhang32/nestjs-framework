import {
  closeTestApp,
  createTestApp,
  type TestApp,
} from '../../helpers/create-test-app.js';
import { seedSystem, type SystemSeed } from '../../helpers/seed-system.js';

describe('System User (e2e)', () => {
  let ctx: TestApp;
  let seed: SystemSeed;

  beforeAll(async () => {
    ctx = await createTestApp({ refreshSchema: true });
    seed = await seedSystem(ctx.orm.em.fork());
  }, 60_000);

  afterAll(async () => {
    await closeTestApp(ctx);
  });

  it('用户列表', async () => {
    const result = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/system/user/list?pageNum=1&pageSize=10',
    });
    const body = JSON.parse(result.body);
    expect(body.code).toBe(0);
    expect(body.total).toBeGreaterThanOrEqual(2);
    expect(body.rows.map((row: { userName: string }) => row.userName)).toEqual(
      expect.arrayContaining(['admin', 'ry']),
    );
  });

  it('部门树', async () => {
    const result = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/system/user/deptTree',
    });
    const body = JSON.parse(result.body);
    expect(body.code).toBe(0);
    expect(body.data[0]?.label).toBe('测试总部');
  });

  it('用户详情带角色岗位', async () => {
    const result = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: `/system/user/${seed.commonUser.userId}`,
    });
    const body = JSON.parse(result.body);
    expect(body.code).toBe(0);
    expect(body.data.userName).toBe('ry');
    expect(body.roleIds).toContain(seed.commonRole.roleId);
    expect(body.postIds).toContain(seed.post.postId);
  });

  it('不能删除超管用户', async () => {
    const result = await ctx.injectAs(seed.admin.userId, {
      method: 'DELETE',
      url: `/system/user/${seed.admin.userId}`,
    });
    const body = JSON.parse(result.body);
    expect(body.code).not.toBe(0);
    expect(body.msg).toContain('超级管理员');
  });

  it('新增用户（登录账号唯一）', async () => {
    const duplicate = await ctx.injectAs(seed.admin.userId, {
      method: 'POST',
      url: '/system/user',
      headers: { 'content-type': 'application/json' },
      payload: {
        userName: 'ry',
        nickName: '重复',
        password: 'pass123',
        email: '',
        phonenumber: '',
        sex: '0',
        status: '0',
        deptId: seed.dept.deptId,
        roleIds: [seed.commonRole.roleId],
        postIds: [],
      },
    });
    expect(JSON.parse(duplicate.body).code).not.toBe(0);

    const created = await ctx.injectAs(seed.admin.userId, {
      method: 'POST',
      url: '/system/user',
      headers: { 'content-type': 'application/json' },
      payload: {
        userName: 'alice',
        nickName: '爱丽丝',
        password: 'pass123',
        email: 'alice@test.local',
        phonenumber: '13800000003',
        sex: '0',
        status: '0',
        deptId: seed.dept.deptId,
        roleIds: [seed.commonRole.roleId],
        postIds: [seed.post.postId],
      },
    });
    expect(JSON.parse(created.body).code).toBe(0);

    const list = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/system/user/list?userName=alice&pageNum=1&pageSize=10',
    });
    const body = JSON.parse(list.body);
    expect(body.rows).toHaveLength(1);
    expect(body.rows[0].nickName).toBe('爱丽丝');

    const logs = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/monitor/operlog/list?title=用户管理&pageNum=1&pageSize=10',
    });
    const logBody = JSON.parse(logs.body);
    expect(logBody.code).toBe(0);
    expect(logBody.total).toBeGreaterThanOrEqual(1);
    expect(logBody.rows.some((row: { businessType: number }) => row.businessType === 1)).toBe(
      true,
    );
  });
});
