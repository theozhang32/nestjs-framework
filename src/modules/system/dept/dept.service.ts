import { Injectable } from '@nestjs/common';
import { BizException } from '../../../common/errors/biz.exception.js';
import { STATUS_DISABLED, STATUS_NORMAL } from '../shared/status.js';
import { toDeptView, DeptView } from './dept.mapper.js';
import { DeptRepository } from './dept.repository.js';
import {
  CreateDept,
  DeptListQuery,
  UpdateDept,
  UpdateDeptSort,
} from './dept.schemas.js';

@Injectable()
export class DeptService {
  constructor(private readonly depts: DeptRepository) {}

  async list(query: DeptListQuery): Promise<DeptView[]> {
    const rows = await this.depts.findList(query);
    return rows.map(toDeptView);
  }

  async listExclude(deptId: number): Promise<DeptView[]> {
    const rows = await this.depts.findList();
    const excluded = String(deptId);
    return rows
      .filter(
        (dept) =>
          dept.deptId !== deptId &&
          !dept.ancestors.split(',').includes(excluded),
      )
      .map(toDeptView);
  }

  async findOne(deptId: number): Promise<DeptView> {
    return toDeptView(await this.require(deptId));
  }

  async create(input: CreateDept, operatorName = ''): Promise<void> {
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
      operatorName,
    });
  }

  async update(input: UpdateDept, operatorName = ''): Promise<void> {
    const current = await this.require(input.deptId);
    if (input.parentId === input.deptId) {
      throw new BizException(
        `修改部门「${input.deptName}」失败，上级部门不能是自己`,
      );
    }
    await this.assertNotDescendant(input.deptId, input.parentId);
    await this.assertUniqueName(input.deptName, input.parentId, input.deptId);
    if (
      input.status === STATUS_DISABLED &&
      (await this.depts.countNormalChildren(input.deptId)) > 0
    ) {
      throw new BizException('该部门包含未停用的子部门！');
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
      operatorName,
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

  async updateSort(pairs: UpdateDeptSort): Promise<void> {
    for (const pair of pairs) {
      await this.require(pair.deptId);
    }
    await this.depts.updateOrders(pairs);
  }

  async remove(deptId: number): Promise<void> {
    await this.require(deptId);
    if ((await this.depts.countChildren(deptId)) > 0) {
      throw new BizException('存在下级部门,不允许删除', 601);
    }
    if ((await this.depts.countUsers(deptId)) > 0) {
      throw new BizException('部门存在用户,不允许删除', 601);
    }
    await this.depts.softDelete(deptId);
  }

  private async require(deptId: number) {
    const dept = await this.depts.findById(deptId);
    if (!dept) {
      throw new BizException('部门不存在', 404);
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
      throw new BizException('上级部门不存在', 404);
    }
    if (requireEnabled && parent.status !== STATUS_NORMAL) {
      throw new BizException('部门停用，不允许新增');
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
        `${deptId == null ? '新增' : '修改'}部门「${deptName}」失败，部门名称已存在`,
      );
    }
  }

  private async assertNotDescendant(deptId: number, parentId: number) {
    if (parentId === 0) {
      return;
    }
    const parent = await this.depts.findById(parentId);
    if (!parent) {
      throw new BizException('上级部门不存在', 404);
    }
    if (parent.ancestors.split(',').includes(String(deptId))) {
      throw new BizException('上级部门不能是自己的子部门');
    }
  }
}
