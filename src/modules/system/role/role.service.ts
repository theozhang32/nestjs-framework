import { Injectable, StreamableFile } from '@nestjs/common';
import { formatDateTime, parseDateEnd, parseDateTime } from '../../../common/datetime.js';
import { excelFile, writeExcel } from '../../../common/excel/excel.js';
import { BizException } from '../../../common/errors/biz.exception.js';
import { GlobalErrorCodes } from '../../../common/errors/global-error-codes.js';
import { SystemErrorCodes } from '../error-codes.js';
import { AJAX_SUCCESS_CODE } from '../../../common/response/ajax-result.js';
import {
  buildTreeSelect,
  strictCheckedIds,
  TreeSelect,
} from '../../../common/tree.js';
import { DeptRepository } from '../dept/dept.repository.js';
import { PermissionRepository } from '../permission/permission.repository.js';
import {
  dataScopeWithinActor,
  deptDataScope,
  grantsWithinActor,
  isRootActor,
  ScopeActor,
  userDataScope,
} from '../shared/data-scope.js';
import { DATA_SCOPE_CUSTOM, STATUS_NORMAL } from '../shared/status.js';
import { User } from '../user/user.entity.js';
import { UserRepository } from '../user/user.repository.js';
import type { Role } from './role.entity.js';
import { roleExportColumns } from './role.excel.js';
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

const ROLE_LIST_PERMISSION = 'system:role:list';
const ROLE_QUERY_PERMISSION = 'system:role:query';
const ROLE_EDIT_PERMISSION = 'system:role:edit';
const ROLE_REMOVE_PERMISSION = 'system:role:remove';
const ROLE_EXPORT_PERMISSION = 'system:role:export';

@Injectable()
export class RoleService {
  constructor(
    private readonly roles: RoleRepository,
    private readonly depts: DeptRepository,
    private readonly permissions: PermissionRepository,
    private readonly users: UserRepository,
  ) {}

  /** 按条件分页查询角色。 */
  async list(query: RoleListQuery, operator: ScopeActor) {
    this.assertRange(query.beginTime, query.endTime);
    const matched = await this.roles.findMatching(query);
    const visible = isRootActor(operator)
      ? matched
      : await this.keepWithin(matched, operator, ROLE_LIST_PERMISSION);
    const start = (query.pageNum - 1) * query.pageSize;
    const page = visible.slice(start, start + query.pageSize);
    return { rows: page.map((role) => toRoleView(role)), total: visible.length };
  }

  /** 按当前筛选导出角色 Excel。 */
  async export(
    query: RoleListQuery,
    operator: ScopeActor,
  ): Promise<StreamableFile> {
    this.assertRange(query.beginTime, query.endTime);
    const matched = await this.roles.findMatching(query);
    const visible = isRootActor(operator)
      ? matched
      : await this.keepWithin(matched, operator, ROLE_EXPORT_PERMISSION);
    const buffer = await writeExcel(
      '角色数据',
      roleExportColumns,
      visible.map((role) => toRoleView(role)),
    );
    return excelFile(buffer, '角色数据.xlsx');
  }

  /** 查询全部未删除角色，供下拉使用。 */
  async options(): Promise<RoleView[]> {
    const rows = await this.roles.findAllExisting();
    return rows.map((role) => toRoleView(role));
  }

  /** 查询角色详情。 */
  async findOne(roleId: number, operator: ScopeActor): Promise<RoleView> {
    await this.checkRoleDataScope(roleId, operator, ROLE_QUERY_PERMISSION);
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

  /** 分页查询已分配该角色的用户。 */
  async allocatedUsers(query: AllocatedUserQuery, operator: ScopeActor) {
    await this.checkRoleDataScope(query.roleId, operator, ROLE_LIST_PERMISSION);
    const scope = userDataScope(operator, ROLE_LIST_PERMISSION);
    const [rows, total] = await this.roles.findAllocatedUsers(query, scope);
    return { rows: rows.map(toAllocatedUser), total };
  }

  /** 分页查询未分配该角色的用户。 */
  async unallocatedUsers(query: AllocatedUserQuery, operator: ScopeActor) {
    await this.checkRoleDataScope(query.roleId, operator, ROLE_LIST_PERMISSION);
    const scope = userDataScope(operator, ROLE_LIST_PERMISSION);
    const [rows, total] = await this.roles.findUnallocatedUsers(query, scope);
    return { rows: rows.map(toAllocatedUser), total };
  }

  /** 查询角色数据权限对应的部门树及已选节点。 */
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

  /** 新增角色。权限为空，数据范围为仅本人，部门关联留空。 */
  async create(input: CreateRole, operator: ScopeActor): Promise<void> {
    await this.assertUnique(input.roleName, input.roleKey);
    await this.roles.add({
      roleName: input.roleName,
      roleKey: input.roleKey,
      roleSort: input.roleSort,
      status: input.status,
      remark: input.remark ?? null,
      operatorName: operator.userName,
    });
  }

  /** 修改角色资料。不改数据范围，也不改权限关联。 */
  async update(input: UpdateRole, operator: ScopeActor): Promise<void> {
    await this.checkRoleDataScope(input.roleId, operator, ROLE_EDIT_PERMISSION);
    const current = await this.require(input.roleId);
    this.assertOperable(current.isRoot);
    await this.assertUnique(input.roleName, input.roleKey, input.roleId);
    await this.roles.update(input.roleId, {
      roleName: input.roleName,
      roleKey: input.roleKey,
      roleSort: input.roleSort,
      status: input.status,
      remark: input.remark ?? null,
      operatorName: operator.userName,
    });
  }

  /** 全量覆盖角色权限。空列表表示清空。 */
  async assignPermissions(
    roleId: number,
    permissionIds: number[],
    operator: ScopeActor,
  ): Promise<void> {
    await this.checkRoleDataScope(roleId, operator, ROLE_EDIT_PERMISSION);
    const current = await this.require(roleId);
    this.assertOperable(current.isRoot);
    await this.assertPermissionIds(permissionIds, operator);
    const saved = await this.roles.replacePermissions(roleId, [
      ...new Set(permissionIds),
    ]);
    if (!saved) {
      throw new BizException(SystemErrorCodes.ROLE_NOT_EXISTS);
    }
  }

  /** 修改角色启用状态。 */
  async changeStatus(input: RoleStatus, operator: ScopeActor): Promise<void> {
    await this.checkRoleDataScope(input.roleId, operator, ROLE_EDIT_PERMISSION);
    const current = await this.require(input.roleId);
    this.assertOperable(current.isRoot);
    await this.roles.updateStatus(
      input.roleId,
      input.status,
      operator.userName,
    );
  }

  /** 修改角色数据权限范围。 */
  async authDataScope(input: RoleDataScope, operator: ScopeActor): Promise<void> {
    await this.checkRoleDataScope(input.roleId, operator, ROLE_EDIT_PERMISSION);
    const current = await this.require(input.roleId);
    this.assertOperable(current.isRoot);
    const deptIds = input.dataScope === DATA_SCOPE_CUSTOM ? input.deptIds : [];
    await this.assertGrant([], input.dataScope, deptIds, operator, ROLE_EDIT_PERMISSION);
    const saved = await this.roles.authDataScope(input.roleId, {
      dataScope: input.dataScope,
      deptCheckStrictly: input.deptCheckStrictly,
      deptIds,
      operatorName: operator.userName,
    });
    if (!saved) {
      throw new BizException(SystemErrorCodes.ROLE_NOT_EXISTS);
    }
  }

  /** 删除角色。 */
  async remove(roleIds: number[], operator: ScopeActor): Promise<void> {
    for (const roleId of roleIds) {
      await this.checkRoleDataScope(roleId, operator, ROLE_REMOVE_PERMISSION);
      const role = await this.require(roleId);
      this.assertOperable(role.isRoot);
      const used = await this.roles.countUsers(roleId);
      if (used > 0) {
        throw new BizException(SystemErrorCodes.ROLE_ALREADY_ASSIGNED, role.roleName);
      }
    }
    await this.roles.softDelete(roleIds, operator.userName);
  }

  /** 取消单个用户的角色授权。 */
  async cancelAuth(input: CancelAuth, operator: ScopeActor): Promise<void> {
    await this.checkRoleDataScope(input.roleId, operator, ROLE_EDIT_PERMISSION);
    const role = await this.require(input.roleId);
    this.assertOperable(role.isRoot);
    await this.assertUsersInScope([input.userId], operator, ROLE_EDIT_PERMISSION);
    await this.roles.cancelUser(input.roleId, input.userId);
  }

  /** 批量取消用户的角色授权。 */
  async cancelAuthAll(input: BatchAuth, operator: ScopeActor): Promise<void> {
    await this.checkRoleDataScope(input.roleId, operator, ROLE_EDIT_PERMISSION);
    const role = await this.require(input.roleId);
    this.assertOperable(role.isRoot);
    await this.assertUsersInScope(input.userIds, operator, ROLE_EDIT_PERMISSION);
    await this.roles.cancelUsers(input.roleId, input.userIds);
  }

  /** 批量为用户授予角色。 */
  async grantAuth(input: BatchAuth, operator: ScopeActor): Promise<void> {
    await this.checkRoleDataScope(input.roleId, operator, ROLE_EDIT_PERMISSION);
    const role = await this.require(input.roleId);
    this.assertOperable(role.isRoot);
    await this.assertRoleCovered(role, operator, ROLE_EDIT_PERMISSION);
    await this.assertUsers(input.userIds);
    await this.assertUsersInScope(input.userIds, operator, ROLE_EDIT_PERMISSION);
    await this.roles.grantUsers(input.roleId, input.userIds);
  }

  /**
   * 分配已有角色。非超管不能分配 is_root，也不能把超出自己权限或数据范围的角色授出去。
   */
  async assertAssignable(
    roleIds: number[],
    operator: ScopeActor,
    permission: string,
  ): Promise<void> {
    if (roleIds.length === 0) {
      return;
    }
    const unique = [...new Set(roleIds)];
    const roles = await this.roles.findByIds(unique);
    if (roles.length !== unique.length) {
      throw new BizException(SystemErrorCodes.ROLE_NOT_EXISTS_OR_DELETED);
    }
    if (roles.some((role) => role.isRoot === 1) && !isRootActor(operator)) {
      throw new BizException(SystemErrorCodes.ROLE_ADMIN_ASSIGN_DENIED);
    }
    for (const role of roles) {
      if (role.isRoot === 1) {
        continue;
      }
      await this.assertRoleCovered(role, operator, permission);
    }
  }

  private async assertRoleCovered(
    role: Role,
    operator: ScopeActor,
    permission: string,
  ) {
    if (!dataScopeWithinActor(operator, role.dataScope, permission)) {
      throw new BizException(SystemErrorCodes.ROLE_DATA_SCOPE_OVER);
    }
    if (!grantsWithinActor(operator, this.enabledPermissionCodes(role))) {
      throw new BizException(SystemErrorCodes.ROLE_PERM_OVER);
    }
    if (role.dataScope === DATA_SCOPE_CUSTOM) {
      await this.assertDeptsInScope(
        role.depts.getItems().map((dept) => dept.deptId),
        operator,
        permission,
      );
    }
  }

  /**
   * 非超管只能查看和操作落在自己上限内的角色：不是 is_root，权限码是子集，数据范围不更宽，自定义部门在可见范围内。
   * permission 用本次操作的权限码，数据范围按这个权限码上的宽度比较。
   */
  async checkRoleDataScope(
    roleId: number,
    operator: ScopeActor,
    permission: string,
  ): Promise<void> {
    if (isRootActor(operator)) {
      return;
    }
    const role = await this.roles.findById(roleId);
    if (!role || !(await this.roleWithinActor(role, operator, permission))) {
      throw new BizException(SystemErrorCodes.ROLE_NO_ACCESS);
    }
  }

  private async keepWithin(
    roles: Role[],
    operator: ScopeActor,
    permission: string,
  ): Promise<Role[]> {
    const visible: Role[] = [];
    for (const role of roles) {
      if (await this.roleWithinActor(role, operator, permission)) {
        visible.push(role);
      }
    }
    return visible;
  }

  /** 角色当前内容没有超出操作者在 permission 上的上限。 */
  private async roleWithinActor(
    role: Role,
    operator: ScopeActor,
    permission: string,
  ): Promise<boolean> {
    if (role.isRoot === 1) {
      return false;
    }
    if (!dataScopeWithinActor(operator, role.dataScope, permission)) {
      return false;
    }
    if (!grantsWithinActor(operator, this.enabledPermissionCodes(role))) {
      return false;
    }
    if (role.dataScope !== DATA_SCOPE_CUSTOM) {
      return true;
    }
    try {
      await this.assertDeptsInScope(
        role.depts.getItems().map((dept) => dept.deptId),
        operator,
        permission,
      );
      return true;
    } catch (error) {
      if (error instanceof BizException) {
        return false;
      }
      throw error;
    }
  }

  private enabledPermissionCodes(role: Role): string[] {
    return role.permissions
      .getItems()
      .filter((item) => item.status === STATUS_NORMAL && item.code !== '')
      .map((item) => item.code);
  }

  private async require(roleId: number) {
    const role = await this.roles.findById(roleId);
    if (!role) {
      throw new BizException(SystemErrorCodes.ROLE_NOT_EXISTS);
    }
    return role;
  }

  private assertOperable(isRoot: number): void {
    if (isRoot === 1) {
      throw new BizException(SystemErrorCodes.ROLE_ADMIN_OPERATE_DENIED);
    }
  }

  private async assertUnique(
    roleName: string,
    roleKey: string,
    roleId?: number,
  ) {
    const byName = await this.roles.findByName(roleName);
    if (byName && byName.roleId !== roleId) {
      throw new BizException(SystemErrorCodes.ROLE_NAME_DUPLICATE, roleName);
    }
    const byKey = await this.roles.findByKey(roleKey);
    if (byKey && byKey.roleId !== roleId) {
      throw new BizException(SystemErrorCodes.ROLE_KEY_DUPLICATE, roleKey);
    }
  }

  private async assertGrant(
    permissionIds: number[],
    dataScope: string,
    deptIds: number[],
    operator: ScopeActor,
    permission: string,
  ) {
    if (!dataScopeWithinActor(operator, dataScope, permission)) {
      throw new BizException(SystemErrorCodes.ROLE_DATA_SCOPE_OVER);
    }
    await this.assertPermissionIds(permissionIds, operator);
    if (dataScope === DATA_SCOPE_CUSTOM) {
      await this.assertDeptsInScope(deptIds, operator, permission);
    }
  }

  private async assertPermissionIds(
    permissionIds: number[],
    operator: ScopeActor,
  ) {
    const unique = [...new Set(permissionIds)];
    const found =
      unique.length === 0 ? [] : await this.permissions.findByIds(unique);
    if (found.length !== unique.length) {
      throw new BizException(SystemErrorCodes.PERMISSION_NOT_EXISTS);
    }
    if (!grantsWithinActor(operator, found.map((item) => item.code))) {
      throw new BizException(SystemErrorCodes.ROLE_PERM_OVER);
    }
  }

  private async assertDeptsInScope(
    deptIds: number[],
    operator: ScopeActor,
    permission: string,
  ) {
    const unique = [...new Set(deptIds)];
    if (unique.length === 0) {
      return;
    }
    const found = await this.depts.findByIds(unique);
    if (found.length !== unique.length) {
      throw new BizException(SystemErrorCodes.DEPT_NOT_EXISTS_OR_DELETED);
    }
    if (isRootActor(operator)) {
      return;
    }
    const scope = deptDataScope(operator, permission);
    if (!scope) {
      return;
    }
    for (const deptId of unique) {
      const row = await this.depts.findScoped(deptId, scope);
      if (!row) {
        throw new BizException(SystemErrorCodes.DEPT_NO_ACCESS);
      }
    }
  }

  private async assertUsersInScope(
    userIds: number[],
    operator: ScopeActor,
    permission: string,
  ) {
    const unique = [...new Set(userIds)];
    if (unique.length === 0 || isRootActor(operator)) {
      return;
    }
    const visible = await this.users.filterVisibleIds(
      unique,
      userDataScope(operator, permission),
    );
    if (visible.length !== unique.length) {
      throw new BizException(SystemErrorCodes.USER_NO_ACCESS);
    }
  }

  private async assertUsers(userIds: number[]) {
    const unique = [...new Set(userIds)];
    const found = await this.roles.countExistingUsers(unique);
    if (found !== unique.length) {
      throw new BizException(SystemErrorCodes.USER_NOT_EXISTS_OR_DELETED);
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
      throw new BizException(GlobalErrorCodes.TIME_FORMAT_INVALID);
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
