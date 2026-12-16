import { AuthenticationRegistry } from '@nestjs/authentication';
import { Test } from '@nestjs/testing';
import { AuthUserLoader } from '../../../src/modules/auth/auth-user.loader.js';
import { JwtAuthProvider } from '../../../src/modules/auth/jwt-auth.provider.js';
import { LoginSessionService } from '../../../src/modules/auth/login-session.service.js';

describe('JwtAuthProvider.validate', () => {
  const users = { loadById: vi.fn() };
  const sessions = { get: vi.fn(), remove: vi.fn() };
  const registry = { registerProvider: vi.fn() };

  let provider: JwtAuthProvider;

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        JwtAuthProvider,
        { provide: AuthUserLoader, useValue: users },
        { provide: LoginSessionService, useValue: sessions },
        { provide: AuthenticationRegistry, useValue: registry },
      ],
    }).compile();
    provider = module.get(JwtAuthProvider);
  });

  async function validate(claims: Record<string, unknown>) {
    // protected：单测里强转调用
    return (
      provider as unknown as {
        validate: (c: Record<string, unknown>) => Promise<unknown>;
      }
    ).validate(claims);
  }

  it('无 login_user_key 时拒绝', async () => {
    await expect(validate({ sub: '1' })).resolves.toBeNull();
    expect(sessions.get).not.toHaveBeenCalled();
  });

  it('会话不存在时拒绝', async () => {
    sessions.get.mockResolvedValue(undefined);
    await expect(
      validate({ sub: '1', login_user_key: 'tok' }),
    ).resolves.toBeNull();
  });

  it('会话与 sub 一致时装载用户并挂上 tokenId', async () => {
    sessions.get.mockResolvedValue({
      tokenId: 'tok',
      userId: 1,
      userName: 'admin',
    });
    users.loadById.mockResolvedValue({
      userId: 1,
      userName: 'admin',
      roles: [],
    });
    await expect(
      validate({ sub: '1', login_user_key: 'tok' }),
    ).resolves.toEqual({
      userId: 1,
      userName: 'admin',
      roles: [],
      tokenId: 'tok',
    });
  });

  it('用户已删除时清会话并拒绝', async () => {
    sessions.get.mockResolvedValue({ tokenId: 'tok', userId: 1 });
    users.loadById.mockResolvedValue(null);
    await expect(
      validate({ sub: '1', login_user_key: 'tok' }),
    ).resolves.toBeNull();
    expect(sessions.remove).toHaveBeenCalledWith('tok');
  });
});
