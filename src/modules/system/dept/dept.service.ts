import { Injectable } from '@nestjs/common';
import { BizException } from '../../../common/errors/biz.exception.js';
import { SystemErrorCodes } from '../error-codes.js';
import {
  deptDataScope,
  isRootActor,
  ScopeActor,
} from '../shared/data-scope.js';
import { STATUS_DISABLED, STATUS_NORMAL } from '../shared/status.js';
import { toDeptView, DeptView } from './dept.mapper.js';
import { DeptRepository } from './dept.repository.js';
import {
  CreateDept,
  DeptListQuery,
  UpdateDept,
  UpdateDeptSort,
} from './dept.schemas.js';

const DEPT_LIST_PERMISSION = 'system:dept:list';
const DEPT_QUERY_PERMISSION = 'system:dept:query';
const DEPT_ADD_PERMISSION = 'system:dept:add';
const DEPT_EDIT_PERMISSION = 'system:dept:edit';
const DEPT_REMOVE_PERMISSION = 'system:dept:remove';

@Injectable()
export class DeptService {
  constructor(private readonly depts: DeptRepository) {}

  /** 查询当前操作者可见的部门列表。 */
  async list(query: DeptListQuery, operator: ScopeActor): Promise<DeptView[]> {
    const scope = deptDataScope(operator, DEPT_LIST_PERMISSION);
    const rows = await this.depts.findList(query, scope);
    return rows.map(toDeptView);
  }

  /** 查询部门列表，排除指定部门及其下级。 */
  async listExclude(deptId: number, operator: ScopeActor): Promise<DeptView[]> {
    const scope = deptDataScope(operator, DEPT_LIST_PERMISSION);
    const rows = await this.depts.findList({}, scope);
    const excluded = String(deptId);
    return rows
      .filter(
        (dept) =>
          dept.deptId !== deptId &&
          !dept.ancestors.split(',').includes(excluded),
      )
      .map(toDeptView);
  }

  /** 查询部门详情。 */
  async findOne(deptId: number, operator: ScopeActor): Promise<DeptView> {
    await this.checkDeptDataScope(deptId, operator, DEPT_QUERY_PERMISSION);
    return toDeptView(await this.require(deptId));
  }

  /** 新增部门。 */
  async create(input: CreateDept, operator: ScopeActor): Promise<void> {
    if (input.parentId > 0) {
      await this.checkDeptDataScope(input.parentId, operator, DEPT_ADD_PERMISSION);
    }
    await this.assertUniqueName(input.deptName, input.parentId);
    const ancestors = await this.resolveAncestors(input.parentId, true);
    await this.depts.add({
      parentId: input.parentId,
      ancestors,
      deptName: input.deptName,
      orderNum: input.orderNum,
      leader: input.leader ?? null,
      phone: input.phone ?? null,
      email: input.email ?? null,
      status: input.status,
      operatorName: operator.userName,
    });
  }

  /** 修改部门，并同步子部门祖级。 */
  async update(input: UpdateDept, operator: ScopeActor): Promise<void> {
    await this.checkDeptDataScope(input.deptId, operator, DEPT_EDIT_PERMISSION);
    const current = await this.require(input.deptId);
    if (input.parentId === input.deptId) {
      throw new BizException(SystemErrorCodes.DEPT_PARENT_SELF, input.deptName);
    }
    if (input.parentId > 0) {
      await this.checkDeptDataScope(input.parentId, operator, DEPT_EDIT_PERMISSION);
    }
    await this.assertNotDescendant(input.deptId, input.parentId);
    await this.assertUniqueName(input.deptName, input.parentId, input.deptId);
    if (
      input.status === STATUS_DISABLED &&
      (await this.depts.countNormalChildren(input.deptId)) > 0
    ) {
      throw new BizException(SystemErrorCodes.DEPT_HAS_ENABLED_CHILDREN);
    }

    const oldAncestors = current.ancestors;
    const ancestors = await this.resolveAncestors(input.parentId, false);
    await this.depts.update(input.deptId, {
      parentId: input.parentId,
      ancestors,
      deptName: input.deptName,
      orderNum: input.orderNum,
      leader: input.leader ?? null,
      phone: input.phone ?? null,
      email: input.email ?? null,
      status: input.status,
      operatorName: operator.userName,
    });
    await this.depts.updateChildrenAncestors(
      input.deptId,
      ancestors,
      oldAncestors,
    );
    if (input.status === STATUS_NORMAL && ancestors !== '0') {
      const ancestorIds = ancestors
        .split(',')
        .map((part) => Number(part))
        .filter((id) => Number.isInteger(id) && id > 0);
      await this.depts.enableAncestors(ancestorIds);
    }
  }

  /** 批量保存部门显示顺序。 */
  async updateSort(pairs: UpdateDeptSort, operator: ScopeActor): Promise<void> {
    for (const pair of pairs) {
      await this.checkDeptDataScope(pair.deptId, operator, DEPT_EDIT_PERMISSION);
      await this.require(pair.deptId);
    }
    await this.depts.updateOrders(pairs);
  }

  /** 删除部门。 */
  async remove(deptId: number, operator: ScopeActor): Promise<void> {
    await this.checkDeptDataScope(deptId, operator, DEPT_REMOVE_PERMISSION);
    await this.require(deptId);
    if ((await this.depts.countChildren(deptId)) > 0) {
      throw new BizException(SystemErrorCodes.DEPT_HAS_CHILDREN);
    }
    if ((await this.depts.countUsers(deptId)) > 0) {
      throw new BizException(SystemErrorCodes.DEPT_HAS_USERS);
    }
    await this.depts.softDelete(deptId);
  }

  /** 非超管时校验部门是否在操作者数据范围内。 */
  async checkDeptDataScope(
    deptId: number | null | undefined,
    operator: ScopeActor,
    permission: string,
  ): Promise<void> {
    if (deptId == null || isRootActor(operator)) {
      return;
    }
    const scope = deptDataScope(operator, permission);
    const row = await this.depts.findScoped(deptId, scope);
    if (!row) {
      throw new BizException(SystemErrorCodes.DEPT_NO_ACCESS);
    }
  }

  private async require(deptId: number) {
    const dept = await this.depts.findById(deptId);
    if (!dept) {
      throw new BizException(SystemErrorCodes.DEPT_NOT_EXISTS);
    }
    return dept;
  }

  private async resolveAncestors(
    parentId: number,
    requireEnabled: boolean,
  ): Promise<string> {
    if (parentId === 0) {
      return '0';
    }
    const parent = await this.depts.findById(parentId);
    if (!parent) {
      throw new BizException(SystemErrorCodes.DEPT_PARENT_NOT_EXISTS);
    }
    if (requireEnabled && parent.status !== STATUS_NORMAL) {
      throw new BizException(SystemErrorCodes.DEPT_PARENT_DISABLED);
    }
    return `${parent.ancestors},${parent.deptId}`;
  }

  private async assertUniqueName(
    deptName: string,
    parentId: number,
    deptId?: number,
  ) {
    const existing = await this.depts.findByName(deptName, parentId);
    if (existing && existing.deptId !== deptId) {
      throw new BizException(
        SystemErrorCodes.DEPT_NAME_DUPLICATE,
        deptId == null ? '新增' : '修改',
        deptName,
      );
    }
  }

  private async assertNotDescendant(deptId: number, parentId: number) {
    if (parentId === 0) {
      return;
    }
    const parent = await this.depts.findById(parentId);
    if (!parent) {
      throw new BizException(SystemErrorCodes.DEPT_PARENT_NOT_EXISTS);
    }
    if (parent.ancestors.split(',').includes(String(deptId))) {
      throw new BizException(SystemErrorCodes.DEPT_PARENT_IS_CHILD);
    }
  }
}
