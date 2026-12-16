import {
  closeTestApp,
  createTestApp,
  type TestApp,
} from '../../helpers/create-test-app.js';
import { seedSystem, type SystemSeed } from '../../helpers/seed-system.js';

/** 从验证码 SVG 解析算术题答案。 */
function solveCaptcha(imgBase64: string): string {
  const svg = Buffer.from(imgBase64, 'base64').toString('utf8');
  const match = svg.match(/>(\d)\+(\d)=\?</);
  if (!match) {
    throw new Error(`无法解析验证码: ${svg}`);
  }
  return String(Number(match[1]) + Number(match[2]));
}

describe('Monitor Logininfor (e2e)', () => {
  let ctx: TestApp;
  let seed: SystemSeed;

  beforeAll(async () => {
    ctx = await createTestApp({ refreshSchema: true });
    seed = await seedSystem(ctx.orm.em.fork());
  }, 60_000);

  afterAll(async () => {
    await closeTestApp(ctx);
  });

  async function attemptLogin(username: string, password: string) {
    const captchaRes = await ctx.app.inject({
      method: 'GET',
      url: '/captchaImage',
    });
    const captcha = JSON.parse(captchaRes.body) as {
      captchaEnabled: boolean;
      uuid?: string;
      img?: string;
    };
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
    return ctx.app.inject({
      method: 'POST',
      url: '/login',
      headers: { 'content-type': 'application/json' },
      payload,
    });
  }

  it('登录产生日志后可筛选、删除与解锁', async () => {
    await attemptLogin('ry', 'wrong-password');
    await attemptLogin('admin', 'admin123');

    const list = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/monitor/logininfor/list?userName=ry&pageNum=1&pageSize=10',
    });
    const body = JSON.parse(list.body);
    expect(body.code).toBe(0);
    expect(body.total).toBeGreaterThanOrEqual(1);
    expect(
      body.rows.every((row: { userName: string }) => row.userName === 'ry'),
    ).toBe(true);

    const infoId = body.rows[0].infoId as number;
    const removed = await ctx.injectAs(seed.admin.userId, {
      method: 'DELETE',
      url: `/monitor/logininfor/${infoId}`,
    });
    expect(JSON.parse(removed.body).code).toBe(0);

    const unlocked = await ctx.injectAs(seed.admin.userId, {
      method: 'GET',
      url: '/monitor/logininfor/unlock/ry',
    });
    expect(JSON.parse(unlocked.body).code).toBe(0);

    const cleaned = await ctx.injectAs(seed.admin.userId, {
      method: 'DELETE',
      url: '/monitor/logininfor/clean',
    });
    expect(JSON.parse(cleaned.body).code).toBe(0);
  });
});
