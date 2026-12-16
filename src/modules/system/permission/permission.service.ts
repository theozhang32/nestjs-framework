import { Injectable } from '@nestjs/common';
import { BizException } from '../../../common/errors/biz.exception.js';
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

  async list(query: PermissionListQuery): Promise<PermissionView[]> {
    const rows = await this.permissions.findList(query);
    return rows.map(toPermissionView);
  }

  async options(): Promise<PermissionView[]> {
    const rows = await this.permissions.findEnabled();
    return rows.map(toPermissionView);
  }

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

  async create(input: CreatePermission): Promise<void> {
    const existing = await this.permissions.findByCode(input.code);
    if (existing) {
      throw new BizException('权限码已存在');
    }
    await this.permissions.add(input);
  }

  async update(input: UpdatePermission): Promise<void> {
    const current = await this.require(input.permissionId);
    if (input.code !== current.code) {
      const existing = await this.permissions.findByCode(input.code);
      if (existing && existing.permissionId !== input.permissionId) {
        throw new BizException('权限码已存在');
      }
    }
    await this.permissions.update(input.permissionId, input);
  }

  async remove(permissionIds: number[]): Promise<void> {
    for (const permissionId of permissionIds) {
      const permission = await this.require(permissionId);
      const used = await this.permissions.countRoutes(permissionId);
      if (used > 0) {
        throw new BizException(`权限「${permission.name}」已分配给路由，不能删除`);
      }
    }
    await this.permissions.deleteByIds(permissionIds);
  }

  private async require(permissionId: number) {
    const permission = await this.permissions.findById(permissionId);
    if (!permission) {
      throw new BizException('权限不存在', 404);
    }
    return permission;
  }
}
