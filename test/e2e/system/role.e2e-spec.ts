import {
  closeTestApp,
  createTestApp,
  type TestApp,
} from '../../helpers/create-test-app.js';
import { seedSystem, type SystemSeed } from '../../helpers/seed-system.js';

describe('System Role (e2e)', () => {
  let ctx: TestApp;
  let seed: SystemSeed;

  beforeAll(async () => {
    ctx = await createTestApp({ refreshSchema: true });
    seed = await seedSystem(ctx.orm.em.fork());
  }, 60_000);

  afterAll(async () => {
    await closeTestApp(ctx);
  });

  it('列表含种子角色', async () => {
    const result = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/system/role/list?pageNum=1&pageSize=10',
    });
    const body = JSON.parse(result.body);
    expect(body.code).toBe(0);
    expect(body.total).toBeGreaterThanOrEqual(2);
    expect(body.rows.map((row: { roleKey: string }) => row.roleKey)).toEqual(
      expect.arrayContaining(['admin', 'common']),
    );
  });

  it('用户角色编码', async () => {
    const result = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: `/system/role/user/${seed.commonUser.userId}`,
    });
    const body = JSON.parse(result.body);
    expect(body.code).toBe(0);
    expect(body.data).toEqual(['common']);
  });

  it('不能删除超管角色', async () => {
    const result = await ctx.injectAs(seed.admin.userId, {
      method: 'DELETE',
      url: `/system/role/${seed.rootRole.roleId}`,
    });
    const body = JSON.parse(result.body);
    expect(body.code).not.toBe(0);
    expect(body.msg).toContain('超级管理员');
  });

  it('新增角色默认为仅本人，权限单独分配', async () => {
    const created = await ctx.injectAs(seed.admin.userId, {
      method: 'POST',
      url: '/system/role',
      headers: { 'content-type': 'application/json' },
      payload: {
        roleName: '测试角色',
        roleKey: 'tester',
        roleSort: 9,
        status: '0',
      },
    });
    expect(JSON.parse(created.body).code).toBe(0);

    const list = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/system/role/list?roleKey=tester&pageNum=1&pageSize=10',
    });
    const body = JSON.parse(list.body);
    expect(body.rows).toHaveLength(1);
    expect(body.rows[0].roleName).toBe('测试角色');
    const roleId = body.rows[0].roleId as number;

    const before = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: `/system/role/${roleId}`,
    });
    const beforeBody = JSON.parse(before.body);
    expect(beforeBody.data.dataScope).toBe('5');
    expect(beforeBody.data.deptCheckStrictly).toBe(1);
    expect(beforeBody.data.permissionIds).toEqual([]);

    const assigned = await ctx.injectAs(seed.admin.userId, {
      method: 'PUT',
      url: '/system/permission/assign-role-permission',
      headers: { 'content-type': 'application/json' },
      payload: {
        roleId,
        permissionIds: [seed.userListPerm.permissionId],
      },
    });
    expect(JSON.parse(assigned.body).code).toBe(0);

    const after = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: `/system/role/${roleId}`,
    });
    const afterBody = JSON.parse(after.body);
    expect(afterBody.data.dataScope).toBe('5');
    expect(afterBody.data.permissionIds).toEqual([
      seed.userListPerm.permissionId,
    ]);
  });

  it('已分配用户的角色不能删除', async () => {
    const result = await ctx.injectAs(seed.admin.userId, {
      method: 'DELETE',
      url: `/system/role/${seed.commonRole.roleId}`,
    });
    const body = JSON.parse(result.body);
    expect(body.code).not.toBe(0);
    expect(body.msg).toContain('已分配');
  });
});
