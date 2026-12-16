import {
  closeTestApp,
  createTestApp,
  type TestApp,
} from '../../helpers/create-test-app.js';
import { seedSystem, type SystemSeed } from '../../helpers/seed-system.js';

describe('System Post (e2e)', () => {
  let ctx: TestApp;
  let seed: SystemSeed;

  beforeAll(async () => {
    ctx = await createTestApp({ refreshSchema: true });
    seed = await seedSystem(ctx.orm.em.fork());
  }, 60_000);

  afterAll(async () => {
    await closeTestApp(ctx);
  });

  it('列表与下拉含种子岗位', async () => {
    const list = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/system/post/list?pageNum=1&pageSize=10',
    });
    const listBody = JSON.parse(list.body);
    expect(listBody.code).toBe(0);
    expect(listBody.rows.map((row: { postCode: string }) => row.postCode)).toEqual(
      expect.arrayContaining(['ceo']),
    );

    const options = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/system/post/optionselect',
    });
    const optBody = JSON.parse(options.body);
    expect(optBody.code).toBe(0);
    expect(optBody.data.map((row: { postName: string }) => row.postName)).toEqual(
      expect.arrayContaining(['董事长']),
    );
  });

  it('新增岗位、改状态，已分配岗位不能删', async () => {
    const created = await ctx.injectAs(seed.admin.userId, {
      method: 'POST',
      url: '/system/post',
      headers: { 'content-type': 'application/json' },
      payload: {
        postCode: 'dev',
        postName: '开发',
        postSort: 2,
        status: '0',
        remark: '研发岗',
      },
    });
    expect(JSON.parse(created.body).code).toBe(0);

    const list = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/system/post/list?postCode=dev&pageNum=1&pageSize=10',
    });
    const post = JSON.parse(list.body).rows[0] as {
      postId: number;
      postName: string;
    };
    expect(post.postName).toBe('开发');

    const updated = await ctx.injectAs(seed.admin.userId, {
      method: 'PUT',
      url: '/system/post',
      headers: { 'content-type': 'application/json' },
      payload: {
        postId: post.postId,
        postCode: 'dev',
        postName: '高级开发',
        postSort: 2,
        status: '0',
        remark: '研发岗',
      },
    });
    expect(JSON.parse(updated.body).code).toBe(0);

    const blocked = await ctx.injectAs(seed.admin.userId, {
      method: 'DELETE',
      url: `/system/post/${seed.post.postId}`,
    });
    const blockedBody = JSON.parse(blocked.body);
    expect(blockedBody.code).not.toBe(0);
    expect(blockedBody.msg).toContain('已分配');

    const removed = await ctx.injectAs(seed.admin.userId, {
      method: 'DELETE',
      url: `/system/post/${post.postId}`,
    });
    expect(JSON.parse(removed.body).code).toBe(0);
  });
});
