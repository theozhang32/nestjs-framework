import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Test } from '@nestjs/testing';
import { AppConfigService } from '../../../src/core/config/app-config.service.js';
import { LoginSessionService } from '../../../src/modules/auth/login-session.service.js';
import {
  LOGIN_TOKEN_KEY,
  ONLINE_SESSIONS_KEY,
} from '../../../src/modules/system/shared/cache-keys.js';

describe('LoginSessionService', () => {
  const store = {
    get: vi.fn(),
    set: vi.fn(),
    del: vi.fn(),
  };
  const appConfig = { jwtExpireMinutes: 30 };

  let sessions: LoginSessionService;

  beforeEach(async () => {
    vi.resetAllMocks();
    store.get.mockResolvedValue(undefined);
    const module = await Test.createTestingModule({
      providers: [
        LoginSessionService,
        { provide: CACHE_MANAGER, useValue: store },
        { provide: AppConfigService, useValue: appConfig },
      ],
    }).compile();
    sessions = module.get(LoginSessionService);
  });

  it('create 写入 login_tokens 与 online:sessions 索引', async () => {
    store.get.mockResolvedValueOnce([]); // index read in addToIndex
    const session = await sessions.create({
      userId: 1,
      userName: 'admin',
      deptName: '研发',
      ipaddr: '127.0.0.1',
      userAgent: 'Mozilla/5.0 (Macintosh) Chrome/120.0.0.0',
    });

    expect(session.tokenId).toBeTruthy();
    expect(session.userName).toBe('admin');
    expect(session.browser).toBe('Chrome');
    expect(session.os).toBe('Mac OS X');
    expect(session.loginLocation).toBe('内网IP');
    expect(store.set).toHaveBeenCalledWith(
      LOGIN_TOKEN_KEY + session.tokenId,
      expect.objectContaining({ tokenId: session.tokenId, userId: 1 }),
      30 * 60 * 1000,
    );
    expect(store.set).toHaveBeenCalledWith(
      ONLINE_SESSIONS_KEY,
      [session.tokenId],
      0,
    );
  });

  it('list 跳过已过期索引并按登录时间倒序', async () => {
    const a = {
      tokenId: 'a',
      userId: 1,
      userName: 'admin',
      deptName: '',
      ipaddr: '1.1.1.1',
      loginLocation: '',
      browser: '',
      os: '',
      loginTime: 100,
      expireTime: 200,
    };
    const b = { ...a, tokenId: 'b', loginTime: 300, userName: 'demo' };
    store.get
      .mockResolvedValueOnce(['a', 'gone', 'b']) // index
      .mockResolvedValueOnce(a) // get a
      .mockResolvedValueOnce(undefined) // get gone
      .mockResolvedValueOnce(b); // get b

    const rows = await sessions.list();
    expect(rows.map((row) => row.tokenId)).toEqual(['b', 'a']);
    expect(store.set).toHaveBeenCalledWith(ONLINE_SESSIONS_KEY, ['a', 'b'], 0);
  });

  it('list 支持按 ip / 用户名精确过滤', async () => {
    const session = {
      tokenId: 't1',
      userId: 1,
      userName: 'admin',
      deptName: '',
      ipaddr: '10.0.0.1',
      loginLocation: '',
      browser: '',
      os: '',
      loginTime: 1,
      expireTime: 2,
    };
    store.get.mockResolvedValueOnce(['t1']).mockResolvedValueOnce(session);
    await expect(
      sessions.list({ ipaddr: '10.0.0.1', userName: 'admin' }),
    ).resolves.toHaveLength(1);

    store.get.mockResolvedValueOnce(['t1']).mockResolvedValueOnce(session);
    await expect(sessions.list({ userName: 'other' })).resolves.toEqual([]);
  });

  it('remove 删除会话与索引', async () => {
    store.get.mockResolvedValueOnce(['t1', 't2']);
    await sessions.remove('t1');
    expect(store.del).toHaveBeenCalledWith(LOGIN_TOKEN_KEY + 't1');
    expect(store.set).toHaveBeenCalledWith(ONLINE_SESSIONS_KEY, ['t2'], 0);
  });
});
