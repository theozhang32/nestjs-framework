import {
  closeTestApp,
  createTestApp,
  type TestApp,
} from '../../helpers/create-test-app.js';
import { seedSystem, type SystemSeed } from '../../helpers/seed-system.js';

/** 从验证码 SVG 解析算术题答案（无头登录用）。 */
function solveCaptcha(imgBase64: string): string {
  const svg = Buffer.from(imgBase64, 'base64').toString('utf8');
  const match = svg.match(/>(\d)\+(\d)=\?</);
  if (!match) {
    throw new Error(`无法解析验证码: ${svg}`);
  }
  return String(Number(match[1]) + Number(match[2]));
}

describe('Auth (e2e)', () => {
  let ctx: TestApp;
  let seed: SystemSeed;

  beforeAll(async () => {
    ctx = await createTestApp({ refreshSchema: true });
    seed = await seedSystem(ctx.orm.em.fork());
  }, 60_000);

  afterAll(async () => {
    await closeTestApp(ctx);
  });

  async function loginAs(
    username: string,
    password: string,
  ): Promise<{ token: string; body: Record<string, unknown> }> {
    const captchaRes = await ctx.app.inject({
      method: 'GET',
      url: '/captchaImage',
    });
    const captcha = JSON.parse(captchaRes.body) as {
      captchaEnabled: boolean;
      uuid?: string;
      img?: string;
    };
    expect(captchaRes.statusCode).toBe(200);

    const payload: Record<string, string> = {
      username,
      password,
      code: '',
      uuid: '',
    };
    if (captcha.captchaEnabled && captcha.img && captcha.uuid) {
      payload.code = solveCaptcha(captcha.img);
      payload.uuid = captcha.uuid;
    }

    const loginRes = await ctx.app.inject({
      method: 'POST',
      url: '/login',
      headers: { 'content-type': 'application/json' },
      payload,
    });
    const body = JSON.parse(loginRes.body) as Record<string, unknown>;
    return { token: String(body.token ?? ''), body };
  }

  it('获取验证码图片', async () => {
    const result = await ctx.app.inject({
      method: 'GET',
      url: '/captchaImage',
    });
    const body = JSON.parse(result.body);
    expect(result.statusCode).toBe(200);
    expect(body.code).toBe(0);
    expect(typeof body.captchaEnabled).toBe('boolean');
    if (body.captchaEnabled) {
      expect(body.uuid).toBeTruthy();
      expect(body.img).toBeTruthy();
    }
  });

  it('管理员登录后可 getInfo / getRouters，退出后会话失效', async () => {
    const { token, body: loginBody } = await loginAs('admin', 'admin123');
    expect(loginBody.code).toBe(0);
    expect(token).toBeTruthy();

    const headers = { authorization: `Bearer ${token}` };

    const info = await ctx.app.inject({
      method: 'GET',
      url: '/getInfo',
      headers,
    });
    const infoBody = JSON.parse(info.body);
    expect(infoBody.code).toBe(0);
    expect(infoBody.user.userName).toBe('admin');
    expect(infoBody.roles).toEqual(expect.arrayContaining(['admin']));
    expect(infoBody.permissions).toEqual(['*:*:*']);

    const routers = await ctx.app.inject({
      method: 'GET',
      url: '/getRouters',
      headers,
    });
    const routerBody = JSON.parse(routers.body);
    expect(routerBody.code).toBe(0);
    expect(routerBody.data[0]?.name).toBe('System');
    expect(routerBody.data[0]?.children?.[0]?.name).toBe('User');

    const logout = await ctx.app.inject({
      method: 'POST',
      url: '/logout',
      headers,
    });
    expect(JSON.parse(logout.body).code).toBe(0);

    const after = await ctx.app.inject({
      method: 'GET',
      url: '/getInfo',
      headers,
    });
    expect(JSON.parse(after.body).code).toBe(401);
  });

  it('错误密码登录失败并写入登录日志', async () => {
    const { body } = await loginAs('admin', 'wrong-password');
    expect(body.code).not.toBe(0);
    expect(String(body.msg)).toMatch(/密码|用户/);

    const logs = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/monitor/logininfor/list?userName=admin&pageNum=1&pageSize=20',
    });
    const logBody = JSON.parse(logs.body);
    expect(logBody.code).toBe(0);
    expect(
      logBody.rows.some(
        (row: { status: string; msg: string }) =>
          row.status === '1' && row.msg.includes('密码'),
      ),
    ).toBe(true);
  });

  it('正确密码可解锁屏幕', async () => {
    const ok = await ctx.injectAs(seed.admin.userId, {
      method: 'POST',
      url: '/unlockscreen',
      headers: { 'content-type': 'application/json' },
      payload: { password: 'admin123' },
    });
    expect(JSON.parse(ok.body).code).toBe(0);

    const bad = await ctx.injectAs(seed.admin.userId, {
      method: 'POST',
      url: '/unlockscreen',
      headers: { 'content-type': 'application/json' },
      payload: { password: 'bad' },
    });
    expect(JSON.parse(bad.body).code).not.toBe(0);
  });
});
