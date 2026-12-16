import { TokenService } from '@nestjs/authentication';
import { Test } from '@nestjs/testing';
import { AuthService } from '../../../src/modules/auth/auth.service.js';
import { CaptchaService } from '../../../src/modules/auth/captcha.service.js';
import { CredentialsService } from '../../../src/modules/auth/credentials.service.js';
import { LoginSessionService } from '../../../src/modules/auth/login-session.service.js';
import { AppConfigService } from '../../../src/core/config/app-config.service.js';
import { BizException } from '../../../src/common/errors/biz.exception.js';
import { ConfigService } from '../../../src/modules/system/config/config.service.js';
import { LogininforService } from '../../../src/modules/monitor/logininfor/logininfor.service.js';
import { PermissionService } from '../../../src/modules/system/permission/permission.service.js';
import { RoleService } from '../../../src/modules/system/role/role.service.js';
import { RouteService } from '../../../src/modules/system/route/route.service.js';
import { SystemCache } from '../../../src/modules/system/shared/system-cache.js';
import { UserService } from '../../../src/modules/system/user/user.service.js';

describe('AuthService.login', () => {
  const credentials = { verify: vi.fn() };
  const tokens = { issue: vi.fn() };
  const sessions = { create: vi.fn(), remove: vi.fn() };
  const captcha = { verify: vi.fn() };
  const cache = {
    getPwdErrCnt: vi.fn(),
    setPwdErrCnt: vi.fn(),
    clearPwdErrCnt: vi.fn(),
  };
  const appConfig = {
    loginMaxRetry: 5,
    jwtSecret: 'test-jwt-secret-at-least-32-bytes!!',
  };
  const configs = { valueByKey: vi.fn() };
  const users = { recordLogin: vi.fn(), findByUserName: vi.fn(), findCredential: vi.fn() };
  const roles = { roleKeysForUser: vi.fn() };
  const permissions = { codesForUser: vi.fn() };
  const routes = { accessibleTree: vi.fn() };
  const loginLogs = { record: vi.fn() };

  let service: AuthService;

  beforeEach(async () => {
    vi.resetAllMocks();
    captcha.verify.mockResolvedValue(true);
    cache.getPwdErrCnt.mockResolvedValue(0);
    sessions.create.mockResolvedValue({ tokenId: 'sess-1' });
    tokens.issue.mockResolvedValue({ accessToken: 'jwt-token' });
    loginLogs.record.mockResolvedValue(undefined);
    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: CredentialsService, useValue: credentials },
        { provide: TokenService, useValue: tokens },
        { provide: LoginSessionService, useValue: sessions },
        { provide: CaptchaService, useValue: captcha },
        { provide: SystemCache, useValue: cache },
        { provide: AppConfigService, useValue: appConfig },
        { provide: ConfigService, useValue: configs },
        { provide: UserService, useValue: users },
        { provide: RoleService, useValue: roles },
        { provide: PermissionService, useValue: permissions },
        { provide: RouteService, useValue: routes },
        { provide: LogininforService, useValue: loginLogs },
      ],
    }).compile();
    service = module.get(AuthService);
  });

  const body = {
    username: 'admin',
    password: 'admin123',
    code: '12',
    uuid: 'u1',
  };
  const client = { ip: '127.0.0.1', userAgent: 'vitest' };

  it('验证码错误时记失败日志并抛出', async () => {
    captcha.verify.mockResolvedValue(false);
    await expect(service.login(body, client)).rejects.toBeInstanceOf(BizException);
    expect(loginLogs.record).toHaveBeenCalledWith(
      expect.objectContaining({ status: '1', msg: '验证码错误' }),
    );
    expect(tokens.issue).not.toHaveBeenCalled();
    expect(sessions.create).not.toHaveBeenCalled();
  });

  it('口令错误累计次数并记日志', async () => {
    credentials.verify.mockResolvedValue({ ok: false, reason: 'bad_credentials' });
    cache.getPwdErrCnt.mockResolvedValueOnce(0).mockResolvedValueOnce(0);
    await expect(service.login(body, client)).rejects.toThrow('用户不存在/密码错误');
    expect(cache.setPwdErrCnt).toHaveBeenCalledWith('admin', 1);
    expect(loginLogs.record).toHaveBeenCalledWith(
      expect.objectContaining({ status: '1', msg: '用户不存在/密码错误' }),
    );
  });

  it('登录成功写入会话、签发带 login_user_key 的 token', async () => {
    credentials.verify.mockResolvedValue({
      ok: true,
      user: { userId: 1, userName: 'admin', deptId: 100, deptName: '研发', roles: [] },
    });
    const result = await service.login(body, client);
    expect(result).toEqual({
      code: 0,
      msg: '操作成功',
      token: 'jwt-token',
    });
    expect(sessions.create).toHaveBeenCalledWith({
      userId: 1,
      userName: 'admin',
      deptName: '研发',
      ipaddr: '127.0.0.1',
      userAgent: 'vitest',
    });
    expect(tokens.issue).toHaveBeenCalledWith('1', {
      method: 'password',
      claims: { login_user_key: 'sess-1' },
    });
    expect(cache.clearPwdErrCnt).toHaveBeenCalledWith('admin');
    expect(users.recordLogin).toHaveBeenCalledWith(1, '127.0.0.1');
    expect(loginLogs.record).toHaveBeenCalledWith(
      expect.objectContaining({ status: '0', msg: '登录成功' }),
    );
  });

  it('无 Authorization 时 logout 仍成功', async () => {
    await expect(service.logout()).resolves.toBeUndefined();
    expect(sessions.remove).not.toHaveBeenCalled();
  });
});
