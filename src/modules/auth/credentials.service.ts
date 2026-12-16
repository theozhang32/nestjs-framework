import { PasswordHasher } from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import { DEL_EXISTS, STATUS_NORMAL } from '../system/shared/status.js';
import { UserService } from '../system/user/user.service.js';
import type { AuthUser } from './auth.types.js';
import { AuthUserLoader } from './auth-user.loader.js';

export type VerifyResult =
  | { ok: true; user: AuthUser }
  | { ok: false; reason: 'bad_credentials' | 'disabled' };

@Injectable()
export class CredentialsService {
  constructor(
    private readonly users: UserService,
    private readonly loader: AuthUserLoader,
    private readonly hasher: PasswordHasher,
  ) {}

  /**
   * 校验口令。未知用户与错误口令同路径（PasswordHasher 对 undefined 走 dummy hash）。
   */
  async verify(userName: string, password: string): Promise<VerifyResult> {
    const credential = await this.users.findCredential(userName);
    const valid = await this.hasher.verify(password, credential?.password);
    if (!valid || !credential) {
      return { ok: false, reason: 'bad_credentials' };
    }
    if (
      credential.delFlag !== DEL_EXISTS ||
      credential.status !== STATUS_NORMAL
    ) {
      return { ok: false, reason: 'disabled' };
    }
    if (this.hasher.needsRehash(credential.password)) {
      await this.users.updatePasswordHash(
        credential.userId,
        await this.hasher.hash(password),
      );
    }
    const user = await this.loader.loadById(credential.userId);
    if (!user) {
      return { ok: false, reason: 'disabled' };
    }
    return { ok: true, user };
  }

  /** 对明文密码做哈希 */
  hash(password: string): Promise<string> {
    return this.hasher.hash(password);
  }

  /** 比对明文密码与已存哈希 */
  matches(password: string, encoded: string | null | undefined): Promise<boolean> {
    return this.hasher.verify(password, encoded);
  }
}
