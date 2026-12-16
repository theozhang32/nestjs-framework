import {
  closeTestApp,
  createTestApp,
  type TestApp,
} from '../../helpers/create-test-app.js';
import { seedSystem, type SystemSeed } from '../../helpers/seed-system.js';

describe('System Dept (e2e)', () => {
  let ctx: TestApp;
  let seed: SystemSeed;

  beforeAll(async () => {
    ctx = await createTestApp({ refreshSchema: true });
    seed = await seedSystem(ctx.orm.em.fork());
  }, 60_000);

  afterAll(async () => {
    await closeTestApp(ctx);
  });

  it('列表与详情返回种子部门', async () => {
    const list = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/system/dept/list',
    });
    const listBody = JSON.parse(list.body);
    expect(listBody.code).toBe(0);
    expect(
      listBody.data.map((row: { deptName: string }) => row.deptName),
    ).toEqual(expect.arrayContaining(['测试总部']));

    const detail = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: `/system/dept/${seed.dept.deptId}`,
    });
    const detailBody = JSON.parse(detail.body);
    expect(detailBody.code).toBe(0);
    expect(detailBody.data.deptName).toBe('测试总部');
  });

  it('新增子部门、改名、排序，有用户的部门不能删', async () => {
    const created = await ctx.injectAs(seed.admin.userId, {
      method: 'POST',
      url: '/system/dept',
      headers: { 'content-type': 'application/json' },
      payload: {
        parentId: seed.dept.deptId,
        deptName: '研发一部',
        orderNum: 1,
        leader: 'alice',
        phone: '13800001111',
        email: 'rd@test.local',
        status: '0',
      },
    });
    expect(JSON.parse(created.body).code).toBe(0);

    const list = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/system/dept/list?deptName=研发一部',
    });
    const child = JSON.parse(list.body).data[0] as {
      deptId: number;
      deptName: string;
      parentId: number;
    };
    expect(child.deptName).toBe('研发一部');
    expect(child.parentId).toBe(seed.dept.deptId);

    const updated = await ctx.injectAs(seed.admin.userId, {
      method: 'PUT',
      url: '/system/dept',
      headers: { 'content-type': 'application/json' },
      payload: {
        deptId: child.deptId,
        parentId: seed.dept.deptId,
        deptName: '研发中心',
        orderNum: 2,
        leader: 'bob',
        status: '0',
      },
    });
    expect(JSON.parse(updated.body).code).toBe(0);

    const sorted = await ctx.injectAs(seed.admin.userId, {
      method: 'PUT',
      url: '/system/dept/updateSort',
      headers: { 'content-type': 'application/json' },
      payload: {
        deptIds: `${seed.dept.deptId},${child.deptId}`,
        orderNums: '0,5',
      },
    });
    expect(JSON.parse(sorted.body).code).toBe(0);

    const blocked = await ctx.injectAs(seed.admin.userId, {
      method: 'DELETE',
      url: `/system/dept/${seed.dept.deptId}`,
    });
    const blockedBody = JSON.parse(blocked.body);
    expect(blockedBody.code).not.toBe(0);
    expect(blockedBody.msg).toMatch(/下级|用户/);

    const removed = await ctx.injectAs(seed.admin.userId, {
      method: 'DELETE',
      url: `/system/dept/${child.deptId}`,
    });
    expect(JSON.parse(removed.body).code).toBe(0);
  });

  it('同级重名部门拒绝新增', async () => {
    const result = await ctx.injectAs(seed.admin.userId, {
      method: 'POST',
      url: '/system/dept',
      headers: { 'content-type': 'application/json' },
      payload: {
        parentId: 0,
        deptName: '测试总部',
        orderNum: 9,
        status: '0',
      },
    });
    const body = JSON.parse(result.body);
    expect(body.code).not.toBe(0);
    expect(body.msg).toContain('已存在');
  });
});
