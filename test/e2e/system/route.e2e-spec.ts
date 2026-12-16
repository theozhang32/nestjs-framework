import {
  closeTestApp,
  createTestApp,
  type TestApp,
} from '../../helpers/create-test-app.js';
import { seedSystem, type SystemSeed } from '../../helpers/seed-system.js';

describe('System Route (e2e)', () => {
  let ctx: TestApp;
  let seed: SystemSeed;

  beforeAll(async () => {
    ctx = await createTestApp({ refreshSchema: true });
    seed = await seedSystem(ctx.orm.em.fork());
  }, 60_000);

  afterAll(async () => {
    await closeTestApp(ctx);
  });

  it('路由列表与树', async () => {
    const list = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/system/route/list',
    });
    const listBody = JSON.parse(list.body);
    expect(listBody.code).toBe(0);
    expect(listBody.data.map((row: { name: string }) => row.name)).toEqual(
      expect.arrayContaining(['System', 'User']),
    );

    const tree = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/system/route/treeselect',
    });
    const treeBody = JSON.parse(tree.body);
    expect(treeBody.code).toBe(0);
    expect(treeBody.data[0]?.label).toBe('系统管理');
    expect(treeBody.data[0]?.children?.[0]?.label).toBe('用户管理');
  });

  it('按用户权限过滤可访问路由树', async () => {
    const adminTree = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: `/system/route/user/${seed.admin.userId}`,
    });
    const adminBody = JSON.parse(adminTree.body);
    expect(adminBody.code).toBe(0);
    expect(adminBody.data[0]?.children?.[0]?.name).toBe('User');

    const commonTree = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: `/system/route/user/${seed.commonUser.userId}`,
    });
    const commonBody = JSON.parse(commonTree.body);
    expect(commonBody.code).toBe(0);
    expect(commonBody.data[0]?.children?.[0]?.name).toBe('User');
  });

  it('有子路由时不能删目录', async () => {
    const result = await ctx.injectAs(seed.admin.userId, {
      method: 'DELETE',
      url: `/system/route/${seed.groupRoute.routeId}`,
    });
    const body = JSON.parse(result.body);
    expect(body.code).not.toBe(0);
    expect(body.msg).toContain('子路由');
  });

  it('新增页面路由并校验组件必填', async () => {
    const bad = await ctx.injectAs(seed.admin.userId, {
      method: 'POST',
      url: '/system/route',
      headers: { 'content-type': 'application/json' },
      payload: {
        parentId: seed.groupRoute.routeId,
        routeType: 'page',
        name: 'Role',
        path: 'role',
        title: '角色管理',
        icon: '',
        orderNum: 2,
        hideInMenu: 0,
        status: '0',
      },
    });
    expect(JSON.parse(bad.body).msg).toContain('组件');

    const ok = await ctx.injectAs(seed.admin.userId, {
      method: 'POST',
      url: '/system/route',
      headers: { 'content-type': 'application/json' },
      payload: {
        parentId: seed.groupRoute.routeId,
        routeType: 'page',
        name: 'Role',
        path: 'role',
        component: 'system/role/index',
        title: '角色管理',
        icon: 'role',
        orderNum: 2,
        hideInMenu: 0,
        permissionId: seed.userAddPerm.permissionId,
        status: '0',
      },
    });
    expect(JSON.parse(ok.body).code).toBe(0);
  });
});
