import { PasswordHasher } from '@nestjs/authentication';
import { Test } from '@nestjs/testing';
import { AuthUserLoader } from '../../../src/modules/auth/auth-user.loader.js';
import { CredentialsService } from '../../../src/modules/auth/credentials.service.js';
import { UserService } from '../../../src/modules/system/user/user.service.js';

describe('CredentialsService.verify', () => {
  const users = {
    findCredential: vi.fn(),
    updatePasswordHash: vi.fn(),
  };
  const loader = { loadById: vi.fn() };
  const hasher = {
    verify: vi.fn(),
    hash: vi.fn(async (p: string) => `rehashed:${p}`),
    needsRehash: vi.fn(() => false),
  };

  let service: CredentialsService;

  beforeEach(async () => {
    vi.resetAllMocks();
    hasher.hash.mockImplementation(async (p: string) => `rehashed:${p}`);
    hasher.needsRehash.mockReturnValue(false);
    const module = await Test.createTestingModule({
      providers: [
        CredentialsService,
        { provide: UserService, useValue: users },
        { provide: AuthUserLoader, useValue: loader },
        { provide: PasswordHasher, useValue: hasher },
      ],
    }).compile();
    service = module.get(CredentialsService);
  });

  it('未知用户与错误口令同路径', async () => {
    users.findCredential.mockResolvedValue(null);
    hasher.verify.mockResolvedValue(false);
    await expect(service.verify('ghost', 'x')).resolves.toEqual({
      ok: false,
      reason: 'bad_credentials',
    });
    expect(hasher.verify).toHaveBeenCalledWith('x', undefined);
  });

  it('口令错误返回 bad_credentials', async () => {
    users.findCredential.mockResolvedValue({
      userId: 2,
      userName: 'ry',
      password: 'hash',
      status: '0',
      delFlag: '0',
    });
    hasher.verify.mockResolvedValue(false);
    await expect(service.verify('ry', 'wrong')).resolves.toEqual({
      ok: false,
      reason: 'bad_credentials',
    });
  });

  it('停用用户返回 disabled', async () => {
    users.findCredential.mockResolvedValue({
      userId: 2,
      userName: 'ry',
      password: 'hash',
      status: '1',
      delFlag: '0',
    });
    hasher.verify.mockResolvedValue(true);
    await expect(service.verify('ry', 'ok')).resolves.toEqual({
      ok: false,
      reason: 'disabled',
    });
  });

  it('口令正确时加载 AuthUser，必要时重哈希', async () => {
    users.findCredential.mockResolvedValue({
      userId: 2,
      userName: 'ry',
      password: 'old-hash',
      status: '0',
      delFlag: '0',
    });
    hasher.verify.mockResolvedValue(true);
    hasher.needsRehash.mockReturnValue(true);
    loader.loadById.mockResolvedValue({
      userId: 2,
      userName: 'ry',
      deptId: 100,
      roles: [],
    });
    await expect(service.verify('ry', 'secret')).resolves.toEqual({
      ok: true,
      user: expect.objectContaining({ userId: 2, userName: 'ry' }),
    });
    expect(users.updatePasswordHash).toHaveBeenCalledWith(2, 'rehashed:secret');
  });
});
