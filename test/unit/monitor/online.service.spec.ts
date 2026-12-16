import { Test } from '@nestjs/testing';
import { LoginSessionService } from '../../../src/modules/auth/login-session.service.js';
import { OnlineService } from '../../../src/modules/monitor/online/online.service.js';

describe('OnlineService', () => {
  const sessions = {
    list: vi.fn(),
    remove: vi.fn(),
  };

  let service: OnlineService;

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        OnlineService,
        { provide: LoginSessionService, useValue: sessions },
      ],
    }).compile();
    service = module.get(OnlineService);
  });

  it('list 投影为 SysUserOnline 字段', async () => {
    sessions.list.mockResolvedValue([
      {
        tokenId: 'tok',
        userId: 1,
        userName: 'admin',
        deptName: '研发',
        ipaddr: '127.0.0.1',
        loginLocation: '内网IP',
        browser: 'Chrome',
        os: 'Mac OS X',
        loginTime: 123,
        expireTime: 456,
      },
    ]);
    const result = await service.list({ ipaddr: '127.0.0.1' });
    expect(sessions.list).toHaveBeenCalledWith({
      ipaddr: '127.0.0.1',
      userName: undefined,
    });
    expect(result).toEqual({
      total: 1,
      rows: [
        {
          tokenId: 'tok',
          deptName: '研发',
          userName: 'admin',
          ipaddr: '127.0.0.1',
          loginLocation: '内网IP',
          browser: 'Chrome',
          os: 'Mac OS X',
          loginTime: 123,
        },
      ],
    });
  });

  it('forceLogout 删除会话', async () => {
    await service.forceLogout('tok');
    expect(sessions.remove).toHaveBeenCalledWith('tok');
  });
});
