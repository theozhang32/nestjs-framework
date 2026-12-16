import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from './auth.types.js';
import { AuthUserLoader } from './auth-user.loader.js';
import { LOGIN_USER_KEY_CLAIM } from './login-session.js';
import { LoginSessionService } from './login-session.service.js';

@Injectable()
export class JwtAuthProvider extends JwtBearerProvider<AuthUser> {
  constructor(
    private readonly users: AuthUserLoader,
    private readonly sessions: LoginSessionService,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this, { order: 0 });
  }

  /**
   * JWT `sub` 仍是 userId；会话靠 claim `login_user_key`。
   * 缓存无会话 → 视为未登录（含强退 / 过期）。
   * 用户状态与角色每次从库装载，权限变更即时生效。
   */
  protected async validate(claims: JwtClaims): Promise<AuthUser | null> {
    const tokenId = claimString(claims[LOGIN_USER_KEY_CLAIM]);
    if (!tokenId) {
      return null;
    }

    const session = await this.sessions.get(tokenId);
    if (!session) {
      return null;
    }

    const sub = claimString(claims.sub);
    const userId = Number(sub);
    if (!Number.isInteger(userId) || userId <= 0 || userId !== session.userId) {
      return null;
    }

    const user = await this.users.loadById(userId);
    if (!user) {
      await this.sessions.remove(tokenId);
      return null;
    }

    return { ...user, tokenId };
  }
}

function claimString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}
