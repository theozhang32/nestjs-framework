import {
  closeTestApp,
  createTestApp,
  type TestApp,
} from '../../helpers/create-test-app.js';
import { seedSystem, type SystemSeed } from '../../helpers/seed-system.js';

describe('System Notice (e2e)', () => {
  let ctx: TestApp;
  let seed: SystemSeed;

  beforeAll(async () => {
    ctx = await createTestApp({ refreshSchema: true });
    seed = await seedSystem(ctx.orm.em.fork());
  }, 60_000);

  afterAll(async () => {
    await closeTestApp(ctx);
  });

  it('管理员发布公告，普通用户顶部可见并标记已读', async () => {
    const created = await ctx.injectAs(seed.admin.userId, {
      method: 'POST',
      url: '/system/notice',
      headers: { 'content-type': 'application/json' },
      payload: {
        noticeTitle: '系统维护通知',
        noticeType: '1',
        noticeContent: '今晚 22:00 维护半小时',
        status: '0',
        remark: 'e2e',
      },
    });
    expect(JSON.parse(created.body).code).toBe(0);

    const list = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/system/notice/list?noticeTitle=系统维护&pageNum=1&pageSize=10',
    });
    const listBody = JSON.parse(list.body);
    expect(listBody.code).toBe(0);
    expect(listBody.rows).toHaveLength(1);
    const noticeId = listBody.rows[0].noticeId as number;

    const top = await ctx.injectAs(seed.commonUser.userId, {
      method: 'GET',
      url: '/system/notice/listTop',
    });
    const topBody = JSON.parse(top.body);
    expect(topBody.code).toBe(0);
    expect(topBody.unreadCount).toBeGreaterThanOrEqual(1);
    expect(
      topBody.data.some(
        (row: { noticeId: number }) => row.noticeId === noticeId,
      ),
    ).toBe(true);

    const marked = await ctx.injectAs(seed.commonUser.userId, {
      method: 'POST',
      url: `/system/notice/markRead?noticeId=${noticeId}`,
    });
    expect(JSON.parse(marked.body).code).toBe(0);

    const readUsers = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: `/system/notice/readUsers/list?noticeId=${noticeId}&pageNum=1&pageSize=10`,
    });
    const readBody = JSON.parse(readUsers.body);
    expect(readBody.code).toBe(0);
    expect(
      readBody.rows.some(
        (row: { userName: string }) => row.userName === 'ry',
      ),
    ).toBe(true);

    const updated = await ctx.injectAs(seed.admin.userId, {
      method: 'PUT',
      url: '/system/notice',
      headers: { 'content-type': 'application/json' },
      payload: {
        noticeId,
        noticeTitle: '系统维护通知（改期）',
        noticeType: '1',
        noticeContent: '改至明日维护',
        status: '0',
      },
    });
    expect(JSON.parse(updated.body).code).toBe(0);

    const detail = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: `/system/notice/${noticeId}`,
    });
    expect(JSON.parse(detail.body).data.noticeTitle).toContain('改期');

    const removed = await ctx.injectAs(seed.admin.userId, {
      method: 'DELETE',
      url: `/system/notice/${noticeId}`,
    });
    expect(JSON.parse(removed.body).code).toBe(0);
  });
});
