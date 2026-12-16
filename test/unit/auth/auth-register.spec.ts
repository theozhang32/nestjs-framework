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

describe('AuthService.register / unlockScreen', () => {
  const credentials = { verify: vi.fn(), matches: vi.fn() };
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
  const users = {
    recordLogin: vi.fn(),
    findByUserName: vi.fn(),
    findCredential: vi.fn(),
    register: vi.fn(),
  };
  const roles = { roleKeysForUser: vi.fn() };
  const permissions = { codesForUser: vi.fn() };
  const routes = { accessibleTree: vi.fn() };
  const loginLogs = { record: vi.fn() };

  let service: AuthService;

  beforeEach(async () => {
    vi.resetAllMocks();
    captcha.verify.mockResolvedValue(true);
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

  it('未开启注册时拒绝', async () => {
    configs.valueByKey.mockResolvedValue('false');
    await expect(
      service.register({
        username: 'new',
        password: 'pass12',
        confirmPassword: 'pass12',
        code: '1',
        uuid: 'u',
      }),
    ).rejects.toThrow('当前系统没有开启注册功能');
  });

  it('开启注册后写入用户', async () => {
    configs.valueByKey.mockResolvedValue('true');
    await service.register({
      username: 'new',
      password: 'pass12',
      confirmPassword: 'pass12',
      code: '1',
      uuid: 'u',
    });
    expect(users.register).toHaveBeenCalledWith('new', 'pass12');
  });

  it('解锁屏密码错误', async () => {
    users.findCredential.mockResolvedValue({ password: 'hash' });
    credentials.matches.mockResolvedValue(false);
    await expect(
      service.unlockScreen(
        { userId: 1, userName: 'admin' } as never,
        { password: 'x' },
      ),
    ).rejects.toBeInstanceOf(BizException);
  });
});
