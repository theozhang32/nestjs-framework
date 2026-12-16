import type { ScopeActor, ScopeRole } from '../system/shared/data-scope.js';

/** 鉴权上下文中的当前用户（不含口令） */
export type AuthUser = {
  userId: number;
  userName: string;
  nickName: string;
  deptId: number | null;
  deptName: string | null;
  email: string;
  phonenumber: string;
  sex: string;
  avatar: string;
  status: string;
  pwdUpdateDate: Date | null;
  roles: ScopeRole[];
  /** 当前登录会话 uuid；有 Bearer 且会话仍在时由 JwtAuthProvider 填入 */
  tokenId?: string;
};

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AuthUser;
    refreshTokens: false;
  }
}

export function toScopeActor(user: AuthUser): ScopeActor {
  return {
    userId: user.userId,
    userName: user.userName,
    deptId: user.deptId,
    roles: user.roles,
  };
}

export function isRootUser(user: AuthUser): boolean {
  return user.roles.some(
    (role) => role.isRoot === 1 && role.status === '0',
  );
}
