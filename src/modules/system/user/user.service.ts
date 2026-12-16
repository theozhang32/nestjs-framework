import { PasswordHasher } from '@nestjs/authentication';
import { Injectable, StreamableFile } from '@nestjs/common';
import { parseDateEnd, parseDateTime } from '../../../common/datetime.js';
import {
  excelFile,
  readExcel,
  writeExcel,
  writeExcelTemplate,
} from '../../../common/excel/excel.js';
import { BizException } from '../../../common/errors/biz.exception.js';
import { GlobalErrorCodes } from '../../../common/errors/global-error-codes.js';
import { SystemErrorCodes } from '../error-codes.js';
import { AJAX_SUCCESS_CODE } from '../../../common/response/ajax-result.js';
import { buildTreeSelect, TreeSelect } from '../../../common/tree.js';
import { ConfigService } from '../config/config.service.js';
import { DeptRepository } from '../dept/dept.repository.js';
import { DeptService } from '../dept/dept.service.js';
import { PostRepository } from '../post/post.repository.js';
import { RoleService } from '../role/role.service.js';
import {
  deptDataScope,
  isRootActor,
  ScopeActor,
  userDataScope,
} from '../shared/data-scope.js';
import { ROOT_USER_ID, STATUS_NORMAL } from '../shared/status.js';
import {
  toUserExcelRow,
  userExportColumns,
  userImportColumns,
} from './user.excel.js';
import { toPostBrief, toUserView } from './user.mapper.js';
import { UserRepository } from './user.repository.js';
import {
  AssignRole,
  CreateUser,
  DeptTreeQuery,
  ResetPassword,
  UpdateProfile,
  UpdatePwd,
  UpdateUser,
  UserListQuery,
  UserStatus,
} from './user.schemas.js';

const USER_LIST_PERMISSION = 'system:user:list';
const USER_QUERY_PERMISSION = 'system:user:query';
const USER_ADD_PERMISSION = 'system:user:add';
const USER_EDIT_PERMISSION = 'system:user:edit';
const USER_REMOVE_PERMISSION = 'system:user:remove';
const USER_RESET_PERMISSION = 'system:user:resetPwd';
const USER_EXPORT_PERMISSION = 'system:user:export';
const USER_IMPORT_PERMISSION = 'system:user:import';
const EXPORT_PAGE_SIZE = 10_000;

@Injectable()
export class UserService {
  constructor(
    private readonly users: UserRepository,
    private readonly roles: RoleService,
    private readonly posts: PostRepository,
    private readonly depts: DeptRepository,
    private readonly deptService: DeptService,
    private readonly configs: ConfigService,
    private readonly hasher: PasswordHasher,
  ) {}

  /** 按条件分页查询用户。 */
  async list(query: UserListQuery, operator: ScopeActor) {
    this.assertRange(query.beginTime, query.endTime);
    const scope = userDataScope(operator, USER_LIST_PERMISSION);
    const [rows, total] = await this.users.findPage(query, scope);
    return { rows: rows.map((user) => toUserView(user)), total };
  }

  /** 按当前筛选导出用户 Excel。 */
  async export(
    query: UserListQuery,
    operator: ScopeActor,
  ): Promise<StreamableFile> {
    this.assertRange(query.beginTime, query.endTime);
    const scope = userDataScope(operator, USER_EXPORT_PERMISSION);
    const [rows] = await this.users.findPage(
      { ...query, pageNum: 1, pageSize: EXPORT_PAGE_SIZE },
      scope,
    );
    const buffer = await writeExcel(
      '用户数据',
      userExportColumns,
      rows.map((user) => toUserExcelRow(toUserView(user))),
    );
    return excelFile(buffer, '用户数据.xlsx');
  }

  /** 下载用户导入模板。 */
  async importTemplate(): Promise<StreamableFile> {
    const buffer = await writeExcelTemplate('用户数据', userImportColumns);
    return excelFile(buffer, '用户导入模板.xlsx');
  }

  /** 从 Excel 导入用户，可选更新已存在账号。 */
  async importUsers(
    file: { buffer: Buffer },
    updateSupport: boolean,
    operator: ScopeActor,
  ): Promise<string> {
    const rows = await readExcel(file.buffer, userImportColumns);
    if (rows.length === 0) {
      throw new BizException(SystemErrorCodes.USER_IMPORT_EMPTY);
    }

    let successNum = 0;
    let failureNum = 0;
    const successMsg: string[] = [];
    const failureMsg: string[] = [];
    const initPassword =
      (await this.configs.valueByKey('sys.user.initPassword')) || '123456';

    for (const row of rows) {
      const userName = row.userName?.trim() ?? '';
      try {
        if (!userName) {
          throw new Error('登录名称不能为空');
        }
        const nickName = row.nickName?.trim() || userName;
        const email = row.email?.trim() ?? '';
        const phonenumber = row.phonenumber?.trim() ?? '';
        const sex = (row.sex?.trim() || '0') as '0' | '1' | '2';
        const status = (row.status?.trim() || '0') as '0' | '1';
        const deptIdRaw = row.deptId?.trim();
        const deptId =
          deptIdRaw && Number.isInteger(Number(deptIdRaw))
            ? Number(deptIdRaw)
            : null;

        const existing = await this.users.findByUserName(userName);
        if (!existing) {
          await this.assertUnique({ userName, phonenumber, email });
          await this.assertDept(deptId, operator, USER_IMPORT_PERMISSION);
          await this.users.add({
            userName,
            nickName,
            email,
            phonenumber,
            sex,
            status,
            deptId,
            remark: null,
            roleIds: [],
            postIds: [],
            password: await this.hasher.hash(initPassword),
            operatorName: operator.userName,
          });
          successNum += 1;
          successMsg.push(`<br/>${successNum}、账号 ${userName} 导入成功`);
        } else if (updateSupport) {
          this.assertOperable(existing.userId);
          await this.assertVisible(
            existing.userId,
            operator,
            USER_IMPORT_PERMISSION,
          );
          await this.assertUnique(
            { userName, phonenumber, email },
            existing.userId,
          );
          await this.assertDept(deptId, operator, USER_IMPORT_PERMISSION);
          const keepDeptId =
            existing.dept?.isInitialized()
              ? existing.dept.unwrap().deptId
              : null;
          await this.users.update(existing.userId, {
            userName,
            nickName,
            email,
            phonenumber,
            sex,
            status,
            deptId: keepDeptId,
            remark: existing.remark ?? null,
            roleIds: existing.roles.getItems().map((role) => role.roleId),
            postIds: existing.posts.getItems().map((post) => post.postId),
            operatorName: operator.userName,
          });
          successNum += 1;
          successMsg.push(`<br/>${successNum}、账号 ${userName} 更新成功`);
        } else {
          failureNum += 1;
          failureMsg.push(`<br/>${failureNum}、账号 ${userName} 已存在`);
        }
      } catch (error) {
        failureNum += 1;
        const reason =
          error instanceof Error ? error.message : '导入失败';
        failureMsg.push(
          `<br/>${failureNum}、账号 ${userName || '(空)'} 导入失败：${reason}`,
        );
      }
    }

    if (failureNum > 0) {
      throw new BizException(
        SystemErrorCodes.USER_IMPORT_FAILED,
        failureNum,
        failureMsg.join(''),
      );
    }
    return `恭喜您，数据已全部导入成功！共 ${successNum} 条，数据如下：${successMsg.join('')}`;
  }

  /** 查询当前操作者可见的部门树。 */
  async deptTree(query: DeptTreeQuery, operator: ScopeActor): Promise<TreeSelect[]> {
    const scope = deptDataScope(operator, USER_LIST_PERMISSION);
    const depts = await this.depts.findList(query, scope);
    return buildTreeSelect(
      depts.map((dept) => ({
        id: dept.deptId,
        parentId: dept.parentId,
        label: dept.deptName,
        disabled: dept.status !== STATUS_NORMAL,
        order: dept.orderNum,
      })),
    );
  }

  /**
   * 新增表单（无 userId）或用户详情。
   * 顶层 roles / posts 供下拉；详情另带 data、roleIds、postIds。
   */
  async form(userId: number | undefined, operator: ScopeActor) {
    if (userId != null) {
      await this.assertVisible(userId, operator, USER_QUERY_PERMISSION);
    }
    const user = userId == null ? null : await this.require(userId);
    const [roleOptions, postOptions] = await Promise.all([
      this.roles.options(),
      this.posts.listAll(),
    ]);
    const assigned = new Set(user?.roles.getItems().map((role) => role.roleId) ?? []);
    const roles = roleOptions.filter(
      (role) =>
        role.isRoot !== 1 || userId === ROOT_USER_ID || assigned.has(role.roleId),
    );
    const payload: Record<string, unknown> = {
      code: AJAX_SUCCESS_CODE,
      msg: '操作成功',
      roles: roles.map((role) => ({
        roleId: role.roleId,
        roleName: role.roleName,
        roleKey: role.roleKey,
        isRoot: role.isRoot,
        status: role.status,
      })),
      posts: postOptions.map(toPostBrief),
    };
    if (user) {
      payload.data = toUserView(user, true);
      payload.roleIds = user.roles.getItems().map((role) => role.roleId);
      payload.postIds = user.posts.getItems().map((post) => post.postId);
    }
    return payload;
  }

  /** 查询用户及其可分配角色，供授权弹窗使用。 */
  async authRoleForm(userId: number, operator: ScopeActor) {
    await this.assertVisible(userId, operator, USER_QUERY_PERMISSION);
    const user = await this.require(userId);
    const roles = await this.roles.grantOptions(userId);
    return {
      code: AJAX_SUCCESS_CODE,
      msg: '操作成功',
      user: toUserView(user, true),
      roles,
    };
  }

  /** 按登录名查询用户，不存在时返回 null。 */
  async findByUserName(userName: string) {
    const user = await this.users.findByUserName(userName);
    return user ? toUserView(user, true) : null;
  }

  /** 登录校验用，只在服务层返回口令，不经过管理端响应。 */
  async findCredential(userName: string) {
    const user = await this.users.findByUserName(userName);
    if (!user) {
      return null;
    }
    const dept = user.dept?.isInitialized() ? user.dept.unwrap() : null;
    return {
      userId: user.userId,
      userName: user.userName,
      password: user.password,
      status: user.status,
      delFlag: user.delFlag,
      deptId: dept?.deptId ?? null,
    };
  }

  /** 新增用户。 */
  async create(input: CreateUser, operator: ScopeActor): Promise<void> {
    await this.assertUnique(input);
    await this.assertDept(input.deptId ?? null, operator, USER_ADD_PERMISSION);
    await this.assertPosts(input.postIds);
    await this.roles.assertAssignable(input.roleIds, operator, USER_ADD_PERMISSION);
    await this.users.add({
      ...input,
      deptId: input.deptId ?? null,
      remark: input.remark ?? null,
      password: await this.hasher.hash(input.password),
      operatorName: operator.userName,
    });
  }

  /** 修改用户。 */
  async update(input: UpdateUser, operator: ScopeActor): Promise<void> {
    this.assertOperable(input.userId);
    await this.assertVisible(input.userId, operator, USER_EDIT_PERMISSION);
    await this.require(input.userId);
    await this.assertUnique(input, input.userId);
    await this.assertDept(input.deptId ?? null, operator, USER_EDIT_PERMISSION);
    await this.assertPosts(input.postIds);
    await this.roles.assertAssignable(input.roleIds, operator, USER_EDIT_PERMISSION);
    await this.users.update(input.userId, {
      ...input,
      deptId: input.deptId ?? null,
      remark: input.remark ?? null,
      operatorName: operator.userName,
    });
  }

  /** 删除用户。 */
  async remove(userIds: number[], operator: ScopeActor): Promise<void> {
    for (const userId of userIds) {
      this.assertOperable(userId);
      if (operator.userId === userId) {
        throw new BizException(SystemErrorCodes.USER_SELF_DELETE_DENIED);
      }
      await this.assertVisible(userId, operator, USER_REMOVE_PERMISSION);
    }
    await this.users.softDelete(userIds, operator.userName);
  }

  /** 修改用户启用状态。 */
  async changeStatus(input: UserStatus, operator: ScopeActor): Promise<void> {
    this.assertOperable(input.userId);
    await this.assertVisible(input.userId, operator, USER_EDIT_PERMISSION);
    const saved = await this.users.updateStatus(
      input.userId,
      input.status,
      operator.userName,
    );
    if (!saved) {
      throw new BizException(SystemErrorCodes.USER_NOT_EXISTS);
    }
  }

  /** 重置用户密码。 */
  async resetPassword(input: ResetPassword, operator: ScopeActor): Promise<void> {
    this.assertOperable(input.userId);
    await this.assertVisible(input.userId, operator, USER_RESET_PERMISSION);
    const saved = await this.users.resetPassword(
      input.userId,
      await this.hasher.hash(input.password),
      operator.userName,
    );
    if (!saved) {
      throw new BizException(SystemErrorCodes.USER_NOT_EXISTS);
    }
  }

  /** 为用户分配角色。 */
  async assignRoles(input: AssignRole, operator: ScopeActor): Promise<void> {
    this.assertOperable(input.userId);
    await this.assertVisible(input.userId, operator, USER_EDIT_PERMISSION);
    await this.roles.assertAssignable(input.roleIds, operator, USER_EDIT_PERMISSION);
    const saved = await this.users.replaceRoles(input.userId, input.roleIds);
    if (!saved) {
      throw new BizException(SystemErrorCodes.USER_NOT_EXISTS);
    }
  }

  /** 更新用户头像。 */
  async updateAvatar(userId: number, avatar: string): Promise<void> {
    const saved = await this.users.updateAvatar(userId, avatar);
    if (!saved) {
      throw new BizException(SystemErrorCodes.USER_NOT_EXISTS);
    }
  }

  /** 查询个人中心资料。 */
  async profile(userId: number) {
    const user = await this.require(userId);
    const roleGroup = user.roles
      .getItems()
      .map((role) => role.roleName)
      .join(',');
    const postGroup = user.posts
      .getItems()
      .map((post) => post.postName)
      .join(',');
    return {
      code: AJAX_SUCCESS_CODE,
      msg: '操作成功',
      data: toUserView(user, true),
      roleGroup,
      postGroup,
    };
  }

  /** 修改个人资料。 */
  async updateProfile(userId: number, input: UpdateProfile): Promise<void> {
    await this.assertUnique(
      {
        userName: (await this.require(userId)).userName,
        phonenumber: input.phonenumber,
        email: input.email,
      },
      userId,
    );
    const saved = await this.users.updateProfile(userId, input);
    if (!saved) {
      throw new BizException(SystemErrorCodes.USER_PROFILE_UPDATE_FAILED);
    }
  }

  /** 校验旧密码后修改个人密码。 */
  async updatePwd(userId: number, input: UpdatePwd): Promise<void> {
    const user = await this.require(userId);
    const ok = await this.hasher.verify(input.oldPassword, user.password);
    if (!ok) {
      throw new BizException(SystemErrorCodes.USER_OLD_PASSWORD_WRONG);
    }
    if (await this.hasher.verify(input.newPassword, user.password)) {
      throw new BizException(SystemErrorCodes.USER_PASSWORD_SAME);
    }
    const saved = await this.users.resetPassword(
      userId,
      await this.hasher.hash(input.newPassword),
      user.userName,
    );
    if (!saved) {
      throw new BizException(SystemErrorCodes.USER_PASSWORD_UPDATE_FAILED);
    }
  }

  /** 开放注册：无角色岗位，nickName 同用户名。 */
  async register(userName: string, password: string): Promise<void> {
    await this.assertUnique({
      userName,
      phonenumber: '',
      email: '',
    });
    await this.users.add({
      userName,
      nickName: userName,
      email: '',
      phonenumber: '',
      sex: '0',
      status: '0',
      deptId: null,
      remark: null,
      roleIds: [],
      postIds: [],
      password: await this.hasher.hash(password),
      operatorName: '',
    });
  }

  /** 记录最近登录 IP 与时间。 */
  async recordLogin(userId: number, loginIp: string, loginDate = new Date()): Promise<void> {
    await this.users.updateLogin(userId, loginIp, loginDate);
  }

  /** 认证层重哈希 / 改密后写回，不走业务校验。 */
  async updatePasswordHash(userId: number, passwordHash: string): Promise<void> {
    const saved = await this.users.resetPassword(userId, passwordHash, '');
    if (!saved) {
      throw new BizException(SystemErrorCodes.USER_NOT_EXISTS);
    }
  }

  private async require(userId: number) {
    const user = await this.users.findById(userId);
    if (!user) {
      throw new BizException(SystemErrorCodes.USER_NOT_EXISTS);
    }
    return user;
  }

  private assertOperable(userId: number): void {
    if (userId === ROOT_USER_ID) {
      throw new BizException(SystemErrorCodes.USER_ADMIN_OPERATE_DENIED);
    }
  }

  /** 目标用户必须落在操作者该权限码对应的数据范围内。 */
  async assertVisible(
    userId: number,
    operator: ScopeActor,
    permission: string,
  ) {
    if (isRootActor(operator)) {
      return;
    }
    const scope = userDataScope(operator, permission);
    const [rows] = await this.users.findPage(
      { pageNum: 1, pageSize: 1, isAsc: 'asc' },
      scope,
      userId,
    );
    if (rows.length === 0) {
      throw new BizException(SystemErrorCodes.USER_NO_ACCESS);
    }
  }

  private async assertUnique(
    input: { userName: string; phonenumber: string; email: string },
    userId?: number,
  ) {
    const byName = await this.users.findByUserName(input.userName);
    if (byName && byName.userId !== userId) {
      throw new BizException(SystemErrorCodes.USER_USERNAME_EXISTS, input.userName);
    }
    if (input.phonenumber) {
      const byPhone = await this.users.findByPhone(input.phonenumber);
      if (byPhone && byPhone.userId !== userId) {
        throw new BizException(SystemErrorCodes.USER_PHONE_EXISTS, input.phonenumber);
      }
    }
    if (input.email) {
      const byEmail = await this.users.findByEmail(input.email);
      if (byEmail && byEmail.userId !== userId) {
        throw new BizException(SystemErrorCodes.USER_EMAIL_EXISTS, input.email);
      }
    }
  }

  private async assertDept(
    deptId: number | null,
    operator: ScopeActor,
    permission: string,
  ) {
    if (deptId == null) {
      return;
    }
    const dept = await this.depts.findById(deptId);
    if (!dept) {
      throw new BizException(SystemErrorCodes.DEPT_NOT_EXISTS_OR_DELETED);
    }
    await this.deptService.checkDeptDataScope(deptId, operator, permission);
  }

  private async assertPosts(postIds: number[]) {
    const unique = [...new Set(postIds)];
    const found = await this.posts.findByIds(unique);
    if (found.length !== unique.length) {
      throw new BizException(SystemErrorCodes.POST_NOT_EXISTS);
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
