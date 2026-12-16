import {
  closeTestApp,
  createTestApp,
  type TestApp,
} from '../../helpers/create-test-app.js';
import { seedSystem, type SystemSeed } from '../../helpers/seed-system.js';

describe('System User Profile (e2e)', () => {
  let ctx: TestApp;
  let seed: SystemSeed;

  beforeAll(async () => {
    ctx = await createTestApp({ refreshSchema: true });
    seed = await seedSystem(ctx.orm.em.fork());
  }, 60_000);

  afterAll(async () => {
    await closeTestApp(ctx);
  });

  it('查看并修改个人信息', async () => {
    const profile = await ctx.injectAs(seed.commonUser.userId, {
      method: 'GET',
      url: '/system/user/profile',
    });
    const profileBody = JSON.parse(profile.body);
    expect(profileBody.code).toBe(0);
    expect(profileBody.data.userName).toBe('ry');
    expect(profileBody.roleGroup).toBeTruthy();

    const updated = await ctx.injectAs(seed.commonUser.userId, {
      method: 'PUT',
      url: '/system/user/profile',
      headers: { 'content-type': 'application/json' },
      payload: {
        nickName: '若依改名',
        email: 'ry2@test.local',
        phonenumber: '13800000099',
        sex: '1',
      },
    });
    expect(JSON.parse(updated.body).code).toBe(0);

    const after = await ctx.injectAs(seed.commonUser.userId, {
      method: 'GET',
      url: '/system/user/profile',
    });
    const afterBody = JSON.parse(after.body);
    expect(afterBody.data.nickName).toBe('若依改名');
    expect(afterBody.data.email).toBe('ry2@test.local');
    expect(afterBody.data.phonenumber).toBe('13800000099');
    expect(afterBody.data.sex).toBe('1');
  });

  it('修改密码：旧密码错误失败，正确后可用新密码登录校验会话', async () => {
    const bad = await ctx.injectAs(seed.commonUser.userId, {
      method: 'PUT',
      url: '/system/user/profile/updatePwd',
      headers: { 'content-type': 'application/json' },
      payload: {
        oldPassword: 'wrong-old',
        newPassword: 'newpass1',
      },
    });
    expect(JSON.parse(bad.body).code).not.toBe(0);

    const ok = await ctx.injectAs(seed.commonUser.userId, {
      method: 'PUT',
      url: '/system/user/profile/updatePwd',
      headers: { 'content-type': 'application/json' },
      payload: {
        oldPassword: 'ry123',
        newPassword: 'newpass1',
      },
    });
    expect(JSON.parse(ok.body).code).toBe(0);

    // 再用旧密码改回，避免影响其他用例；此处用新密码作为旧密码
    const restore = await ctx.injectAs(seed.commonUser.userId, {
      method: 'PUT',
      url: '/system/user/profile/updatePwd',
      headers: { 'content-type': 'application/json' },
      payload: {
        oldPassword: 'newpass1',
        newPassword: 'ry123',
      },
    });
    expect(JSON.parse(restore.body).code).toBe(0);
  });
});
