import { UniqueConstraintViolationException } from '@mikro-orm/core';
import { EntityRepository } from '@mikro-orm/mysql';
import { BizException } from '../../../common/errors/biz.exception.js';
import { SystemErrorCodes } from '../error-codes.js';
import { likeContains } from '../../../common/orm/like.js';
import { Role } from '../role/role.entity.js';
import { UserRole } from '../user/user-role.entity.js';
import { RoleGrant } from './permission-codes.js';
import { Permission } from './permission.entity.js';
import { PermissionListQuery } from './permission.schemas.js';
import { Route } from '../route/route.entity.js';
import { DEL_EXISTS, STATUS_NORMAL } from '../shared/status.js';

export type PermissionWrite = {
  code: string;
  name: string;
  status: string;
};

export class PermissionRepository extends EntityRepository<Permission> {
  findList(query: PermissionListQuery): Promise<Permission[]> {
    return this.find(
      {
        ...(query.code ? { code: { $like: likeContains(query.code) } } : {}),
        ...(query.name ? { name: { $like: likeContains(query.name) } } : {}),
        ...(query.status ? { status: query.status } : {}),
      },
      { orderBy: { permissionId: 'asc' } },
    );
  }

  findEnabled(): Promise<Permission[]> {
    return this.find(
      { status: STATUS_NORMAL },
      { orderBy: { permissionId: 'asc' } },
    );
  }

  findById(permissionId: number): Promise<Permission | null> {
    return this.findOne({ permissionId });
  }

  findByCode(code: string): Promise<Permission | null> {
    return this.findOne({ code });
  }

  findByIds(permissionIds: number[]): Promise<Permission[]> {
    if (permissionIds.length === 0) {
      return Promise.resolve([]);
    }
    return this.find({ permissionId: { $in: permissionIds } });
  }

  async add(input: PermissionWrite): Promise<Permission> {
    const permission = this.create(input);
    try {
      await this.em.flush();
    } catch (error) {
      this.rethrowUnique(error);
    }
    return permission;
  }

  async update(permissionId: number, input: PermissionWrite): Promise<boolean> {
    const permission = await this.findById(permissionId);
    if (!permission) {
      return false;
    }
    permission.code = input.code;
    permission.name = input.name;
    permission.status = input.status;
    try {
      await this.em.flush();
    } catch (error) {
      this.rethrowUnique(error);
    }
    return true;
  }

  countRoutes(permissionId: number): Promise<number> {
    return this.em.count(Route, { permission: permissionId });
  }

  deleteByIds(permissionIds: number[]): Promise<number> {
    if (permissionIds.length === 0) {
      return Promise.resolve(0);
    }
    return this.nativeDelete({
      permissionId: { $in: permissionIds },
    });
  }

  async grantsForUser(userId: number): Promise<RoleGrant[]> {
    const links = await this.em.find(
      UserRole,
      { user: userId },
      { populate: ['role', 'role.permissions'] },
    );
    return links.map((link) => this.toGrant(link.role));
  }

  async grantForRole(roleId: number): Promise<RoleGrant | null> {
    const role = await this.em.findOne(Role, { roleId }, {
      populate: ['permissions'],
    });
    if (!role || role.delFlag !== DEL_EXISTS) {
      return null;
    }
    return this.toGrant(role);
  }

  private toGrant(role: Role): RoleGrant {
    return {
      status: role.status,
      delFlag: role.delFlag,
      isRoot: role.isRoot,
      permissions: role.permissions.getItems().map((item) => ({
        code: item.code,
        status: item.status,
      })),
    };
  }

  private rethrowUnique(error: unknown): never {
    if (error instanceof UniqueConstraintViolationException) {
      throw new BizException(SystemErrorCodes.PERMISSION_CODE_DUPLICATE);
    }
    throw error;
  }
}
