import { Injectable } from '@nestjs/common';
import { AJAX_SUCCESS_CODE } from '../../../common/response/ajax-result.js';
import { formatDateTime, parseDateEnd, parseDateTime } from '../../../common/datetime.js';
import { BizException } from '../../../common/errors/biz.exception.js';
import {
  buildTreeSelect,
  strictCheckedIds,
  TreeSelect,
} from '../../../common/tree.js';
import { DeptRepository } from '../dept/dept.repository.js';
import { ScopeActor } from '../shared/data-scope.js';
import { STATUS_NORMAL } from '../shared/status.js';
import { User } from '../user/user.entity.js';
import { toRoleView, RoleView } from './role.mapper.js';
import { RoleRepository } from './role.repository.js';
import {
  AllocatedUserQuery,
  BatchAuth,
  CancelAuth,
  CreateRole,
  RoleDataScope,
  RoleListQuery,
  RoleStatus,
  UpdateRole,
} from './role.schemas.js';

export type RoleFlagView = RoleView & { flag: boolean };

@Injectable()
export class RoleService {
  constructor(
    private readonly roles: RoleRepository,
    private readonly depts: DeptRepository,
  ) {}

  async list(query: RoleListQuery) {
    this.assertRange(query.beginTime, query.endTime);
    const [rows, total] = await this.roles.findPage(query);
    return { rows: rows.map((role) => toRoleView(role)), total };
  }

  async options(): Promise<RoleView[]> {
    const rows = await this.roles.findAllExisting();
    return rows.map((role) => toRoleView(role));
  }

  async findOne(roleId: number): Promise<RoleView> {
    return toRoleView(await this.require(roleId), true);
  }

  /** 用户拥有的角色编码。role_key 按逗号拆开，与若依 selectRolePermissionByUserId 一致。 */
  async roleKeysForUser(userId: number): Promise<string[]> {
    const roles = await this.roles.rolesOfUser(userId);
    const keys = roles
      .filter((role) => role.status === STATUS_NORMAL)
      .flatMap((role) => role.roleKey.split(','))
      .map((key) => key.trim())
      .filter((key) => key !== '');
    return [...new Set(keys)];
  }

  /**
   * 用户授权弹窗：全部未删除角色，并标出已分配项。
   * 非超管用户不展示 is_root 角色。
   */
  async grantOptions(userId: number): Promise<RoleFlagView[]> {
    const [all, assigned] = await Promise.all([
      this.roles.findAllExisting(),
      this.roles.rolesOfUser(userId),
    ]);
    const assignedIds = new Set(assigned.map((role) => role.roleId));
    const targetIsRoot = assigned.some((role) => role.isRoot === 1);
    return all
      .filter((role) => role.isRoot !== 1 || targetIsRoot)
      .map((role) => ({
        ...toRoleView(role),
        flag: assignedIds.has(role.roleId),
      }));
  }

  async allocatedUsers(query: AllocatedUserQuery) {
    await this.require(query.roleId);
    const [rows, total] = await this.roles.findAllocatedUsers(query);
    return { rows: rows.map(toAllocatedUser), total };
  }

  async unallocatedUsers(query: AllocatedUserQuery) {
    await this.require(query.roleId);
    const [rows, total] = await this.roles.findUnallocatedUsers(query);
    return { rows: rows.map(toAllocatedUser), total };
  }

  async deptTree(roleId: number): Promise<{
    code: number;
    msg: string;
    checkedKeys: number[];
    depts: TreeSelect[];
  }> {
    const role = await this.require(roleId);
    const depts = await this.depts.findList();
    const parentById = new Map(depts.map((dept) => [dept.deptId, dept.parentId]));
    const linked = role.depts.isInitialized()
      ? role.depts.getItems().map((dept) => dept.deptId)
      : [];
    return {
      code: AJAX_SUCCESS_CODE,
      msg: '操作成功',
      checkedKeys: strictCheckedIds(
        linked,
        parentById,
        role.deptCheckStrictly === 1,
      ),
      depts: buildTreeSelect(
        depts.map((dept) => ({
          id: dept.deptId,
          parentId: dept.parentId,
          label: dept.deptName,
          disabled: dept.status !== STATUS_NORMAL,
          order: dept.orderNum,
        })),
      ),
    };
  }

  async create(input: CreateRole, operator?: ScopeActor): Promise<void> {
    await this.assertUnique(input.roleName, input.roleKey);
    await this.assertPermissions(input.permissionIds);
    await this.roles.add({
      ...input,
      remark: input.remark ?? null,
      operatorName: operator?.userName ?? '',
    });
  }

  async update(input: UpdateRole, operator?: ScopeActor): Promise<void> {
    const current = await this.require(input.roleId);
    this.assertOperable(current.isRoot);
    await this.assertUnique(input.roleName, input.roleKey, input.roleId);
    await this.assertPermissions(input.permissionIds);
    await this.roles.update(input.roleId, {
      ...input,
      remark: input.remark ?? null,
      operatorName: operator?.userName ?? '',
    });
  }

  async changeStatus(input: RoleStatus, operator?: ScopeActor): Promise<void> {
    const current = await this.require(input.roleId);
    this.assertOperable(current.isRoot);
    await this.roles.updateStatus(
      input.roleId,
      input.status,
      operator?.userName ?? '',
    );
  }

  async authDataScope(input: RoleDataScope, operator?: ScopeActor): Promise<void> {
    const current = await this.require(input.roleId);
    this.assertOperable(current.isRoot);
    await this.assertDepts(input.deptIds);
    const saved = await this.roles.authDataScope(input.roleId, {
      dataScope: input.dataScope,
      deptCheckStrictly: input.deptCheckStrictly,
      deptIds: input.dataScope === '2' ? input.deptIds : [],
      operatorName: operator?.userName ?? '',
    });
    if (!saved) {
      throw new BizException('角色不存在', 404);
    }
  }

  async remove(roleIds: number[], operator?: ScopeActor): Promise<void> {
    for (const roleId of roleIds) {
      const role = await this.require(roleId);
      this.assertOperable(role.isRoot);
      const used = await this.roles.countUsers(roleId);
      if (used > 0) {
        throw new BizException(`${role.roleName}已分配,不能删除`);
      }
    }
    await this.roles.softDelete(roleIds, operator?.userName ?? '');
  }

  async cancelAuth(input: CancelAuth): Promise<void> {
    const role = await this.require(input.roleId);
    this.assertOperable(role.isRoot);
    await this.roles.cancelUser(input.roleId, input.userId);
  }

  async cancelAuthAll(input: BatchAuth): Promise<void> {
    const role = await this.require(input.roleId);
    this.assertOperable(role.isRoot);
    await this.roles.cancelUsers(input.roleId, input.userIds);
  }

  async grantAuth(input: BatchAuth): Promise<void> {
    const role = await this.require(input.roleId);
    this.assertOperable(role.isRoot);
    await this.assertUsers(input.userIds);
    await this.roles.grantUsers(input.roleId, input.userIds);
  }

  /** 分配角色前的校验，供用户维护调用。 */
  async assertAssignable(roleIds: number[], operator?: ScopeActor): Promise<void> {
    if (roleIds.length === 0) {
      return;
    }
    const unique = [...new Set(roleIds)];
    const roles = await this.roles.findByIds(unique);
    if (roles.length !== unique.length) {
      throw new BizException('角色不存在或已删除');
    }
    const operatorIsRoot = operator?.roles.some(
      (role) => role.isRoot === 1 && role.status === STATUS_NORMAL,
    );
    if (roles.some((role) => role.isRoot === 1) && !operatorIsRoot) {
      throw new BizException('不允许分配超级管理员角色');
    }
  }

  private async require(roleId: number) {
    const role = await this.roles.findById(roleId);
    if (!role) {
      throw new BizException('角色不存在', 404);
    }
    return role;
  }

  private assertOperable(isRoot: number): void {
    if (isRoot === 1) {
      throw new BizException('不允许操作超级管理员角色');
    }
  }

  private async assertUnique(
    roleName: string,
    roleKey: string,
    roleId?: number,
  ) {
    const byName = await this.roles.findByName(roleName);
    if (byName && byName.roleId !== roleId) {
      throw new BizException(`角色名称「${roleName}」已存在`);
    }
    const byKey = await this.roles.findByKey(roleKey);
    if (byKey && byKey.roleId !== roleId) {
      throw new BizException(`角色编码「${roleKey}」已存在`);
    }
  }

  private async assertPermissions(permissionIds: number[]) {
    const unique = [...new Set(permissionIds)];
    const found = await this.roles.countPermissions(unique);
    if (found !== unique.length) {
      throw new BizException('权限不存在');
    }
  }

  private async assertDepts(deptIds: number[]) {
    const unique = [...new Set(deptIds)];
    const found = await this.depts.findByIds(unique);
    if (found.length !== unique.length) {
      throw new BizException('部门不存在或已删除');
    }
  }

  private async assertUsers(userIds: number[]) {
    const unique = [...new Set(userIds)];
    const found = await this.roles.countExistingUsers(unique);
    if (found !== unique.length) {
      throw new BizException('用户不存在或已删除');
    }
  }

  private assertRange(begin?: string, end?: string) {
    try {
      if (begin) {
        parseDateTime(begin);
      }
      if (end) {
        parseDateEnd(end);
      }
    } catch {
      throw new BizException('时间格式不正确', 400);
    }
  }
}

function toAllocatedUser(user: User) {
  const dept = user.dept?.isInitialized() ? user.dept.unwrap() : null;
  return {
    userId: user.userId,
    deptId: dept?.deptId ?? null,
    deptName: dept?.deptName ?? null,
    userName: user.userName,
    nickName: user.nickName,
    email: user.email,
    phonenumber: user.phonenumber,
    status: user.status,
    createTime: formatDateTime(user.createTime),
  };
}
