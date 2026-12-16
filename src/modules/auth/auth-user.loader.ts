import { Injectable } from '@nestjs/common';
import { PermissionService } from '../system/permission/permission.service.js';
import { DEL_EXISTS, STATUS_NORMAL } from '../system/shared/status.js';
import { User } from '../system/user/user.entity.js';
import { UserRepository } from '../system/user/user.repository.js';
import type { AuthUser } from './auth.types.js';

/** 每次请求按 userId 装载当前用户与角色权限（不信任 token claims） */
@Injectable()
export class AuthUserLoader {
  constructor(
    private readonly users: UserRepository,
    private readonly permissions: PermissionService,
  ) {}

  async loadById(userId: number): Promise<AuthUser | null> {
    const user = await this.users.findById(userId);
    if (!user || user.delFlag !== DEL_EXISTS || user.status !== STATUS_NORMAL) {
      return null;
    }
    return this.toAuthUser(user);
  }

  async loadByUserName(userName: string): Promise<AuthUser | null> {
    const user = await this.users.findByUserName(userName);
    if (!user || user.delFlag !== DEL_EXISTS || user.status !== STATUS_NORMAL) {
      return null;
    }
    return this.toAuthUser(user);
  }

  private async toAuthUser(user: User): Promise<AuthUser> {
    const dept = user.dept?.isInitialized() ? user.dept.unwrap() : null;
    const roles = user.roles.getItems().map((role) => ({
      roleId: role.roleId,
      status: role.status,
      isRoot: role.isRoot,
      dataScope: role.dataScope,
      permissionCodes: [] as string[],
    }));

    await Promise.all(
      roles.map(async (role) => {
        if (role.isRoot === 1) {
          return;
        }
        role.permissionCodes = await this.permissions.codesForRole(role.roleId);
      }),
    );

    return {
      userId: user.userId,
      userName: user.userName,
      nickName: user.nickName,
      deptId: dept?.deptId ?? null,
      deptName: dept?.deptName ?? null,
      email: user.email,
      phonenumber: user.phonenumber,
      sex: user.sex,
      avatar: user.avatar,
      status: user.status,
      pwdUpdateDate: user.pwdUpdateDate ?? null,
      roles,
    };
  }
}
