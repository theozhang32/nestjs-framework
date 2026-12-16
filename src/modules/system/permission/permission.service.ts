import { Injectable } from '@nestjs/common';
import { BizException } from '../../../common/errors/biz.exception.js';
import { SystemErrorCodes } from '../error-codes.js';
import {
  resolvePermissionCodes,
  resolveRolePermissionCodes,
} from './permission-codes.js';
import { toPermissionView, PermissionView } from './permission.mapper.js';
import { PermissionRepository } from './permission.repository.js';
import {
  CreatePermission,
  PermissionListQuery,
  UpdatePermission,
} from './permission.schemas.js';

@Injectable()
export class PermissionService {
  constructor(private readonly permissions: PermissionRepository) {}

  /** 按条件查询权限列表。 */
  async list(query: PermissionListQuery): Promise<PermissionView[]> {
    const rows = await this.permissions.findList(query);
    return rows.map(toPermissionView);
  }

  /** 查询启用中的权限，供下拉使用。 */
  async options(): Promise<PermissionView[]> {
    const rows = await this.permissions.findEnabled();
    return rows.map(toPermissionView);
  }

  /** 查询权限详情。 */
  async findOne(permissionId: number): Promise<PermissionView> {
    const permission = await this.require(permissionId);
    return toPermissionView(permission);
  }

  /** 用户生效权限码。超管展开为全部启用权限码。 */
  async codesForUser(userId: number): Promise<string[]> {
    const [roles, catalog] = await Promise.all([
      this.permissions.grantsForUser(userId),
      this.permissions.findEnabled(),
    ]);
    return resolvePermissionCodes(
      roles,
      catalog.map((item) => ({ code: item.code, status: item.status })),
    );
  }

  /** 查询角色生效权限码。 */
  async codesForRole(roleId: number): Promise<string[]> {
    const [role, catalog] = await Promise.all([
      this.permissions.grantForRole(roleId),
      this.permissions.findEnabled(),
    ]);
    if (!role) {
      return [];
    }
    return resolveRolePermissionCodes(
      role,
      catalog.map((item) => ({ code: item.code, status: item.status })),
    );
  }

  /** 新增权限。 */
  async create(input: CreatePermission): Promise<void> {
    const existing = await this.permissions.findByCode(input.code);
    if (existing) {
      throw new BizException(SystemErrorCodes.PERMISSION_CODE_DUPLICATE);
    }
    await this.permissions.add(input);
  }

  /** 修改权限。 */
  async update(input: UpdatePermission): Promise<void> {
    const current = await this.require(input.permissionId);
    if (input.code !== current.code) {
      const existing = await this.permissions.findByCode(input.code);
      if (existing && existing.permissionId !== input.permissionId) {
        throw new BizException(SystemErrorCodes.PERMISSION_CODE_DUPLICATE);
      }
    }
    await this.permissions.update(input.permissionId, input);
  }

  /** 删除权限。 */
  async remove(permissionIds: number[]): Promise<void> {
    for (const permissionId of permissionIds) {
      const permission = await this.require(permissionId);
      const used = await this.permissions.countRoutes(permissionId);
      if (used > 0) {
        throw new BizException(SystemErrorCodes.PERMISSION_ASSIGNED_TO_ROUTE, permission.name);
      }
    }
    await this.permissions.deleteByIds(permissionIds);
  }

  private async require(permissionId: number) {
    const permission = await this.permissions.findById(permissionId);
    if (!permission) {
      throw new BizException(SystemErrorCodes.PERMISSION_NOT_EXISTS);
    }
    return permission;
  }
}
