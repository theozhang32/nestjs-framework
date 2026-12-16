import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from './auth.types.js';
import { AuthUserLoader } from './auth-user.loader.js';

@Injectable()
export class JwtAuthProvider extends JwtBearerProvider<AuthUser> {
  constructor(
    private readonly users: AuthUserLoader,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this, { order: 0 });
  }

  protected async validate(claims: JwtClaims): Promise<AuthUser | null> {
    const sub = claims.sub;
    if (sub == null || sub === '') {
      return null;
    }
    const userId = Number(sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      return null;
    }
    return this.users.loadById(userId);
  }
}
