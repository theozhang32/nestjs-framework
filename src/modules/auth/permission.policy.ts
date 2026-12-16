import { Policy, type PolicyBefore } from '@nestjs/authorization';
import { STATUS_NORMAL } from '../system/shared/status.js';
import type { AuthUser } from './auth.types.js';
import { isRootUser } from './auth.types.js';

/**
 * 按权限码授权（对齐若依 hasPermi）。
 * 超管角色走 before() 放行；其余角色看启用角色上的 permissionCodes。
 */
@Policy()
export class PermissionPolicy implements PolicyBefore<AuthUser> {
  before(user: AuthUser | null) {
    if (user && isRootUser(user)) {
      return true;
    }
  }

  code(user: AuthUser | null, permission: string): boolean {
    if (!user || !permission) {
      return false;
    }
    return user.roles.some(
      (role) =>
        role.status === STATUS_NORMAL &&
        (role.permissionCodes.includes(permission) ||
          role.permissionCodes.includes('*:*:*')),
    );
  }
}
