import { FilterQuery } from '@mikro-orm/core';
import { EntityRepository } from '@mikro-orm/mysql';
import { likeContains } from '../../../common/orm/like.js';
import { withRaw } from '../../../common/orm/raw-filter.js';
import { User } from '../user/user.entity.js';
import { ScopeSql } from '../shared/data-scope.js';
import { DEL_DELETED, DEL_EXISTS, STATUS_NORMAL } from '../shared/status.js';
import { Dept } from './dept.entity.js';
import { DeptListQuery } from './dept.schemas.js';

export type DeptWrite = {
  parentId: number;
  ancestors: string;
  deptName: string;
  orderNum: number;
  leader: string | null;
  phone: string | null;
  email: string | null;
  status: string;
  operatorName: string;
};

export class DeptRepository extends EntityRepository<Dept> {
  findList(
    query: Partial<DeptListQuery> = {},
    scope: ScopeSql | null = null,
  ): Promise<Dept[]> {
    let where: FilterQuery<Dept> = { delFlag: DEL_EXISTS };
    if (query.deptName) {
      where.deptName = { $like: likeContains(query.deptName) };
    }
    if (query.status) {
      where.status = query.status;
    }
    if (scope) {
      where = withRaw(where, scope);
    }
    return this.find(where, {
      orderBy: { parentId: 'asc', orderNum: 'asc', deptId: 'asc' },
    });
  }

  findById(deptId: number): Promise<Dept | null> {
    return this.findOne({ deptId, delFlag: DEL_EXISTS });
  }

  /** 在数据范围内按 id 查一条，用于 checkDeptDataScope */
  findScoped(
    deptId: number,
    scope: ScopeSql | null,
  ): Promise<Dept | null> {
    if (!scope) {
      return this.findById(deptId);
    }
    const where = withRaw(
      { deptId, delFlag: DEL_EXISTS } as FilterQuery<Dept>,
      scope,
    );
    return this.findOne(where);
  }

  findByIds(deptIds: number[]): Promise<Dept[]> {
    if (deptIds.length === 0) {
      return Promise.resolve([]);
    }
    return this.find({
      deptId: { $in: deptIds },
      delFlag: DEL_EXISTS,
    });
  }

  findByName(deptName: string, parentId: number): Promise<Dept | null> {
    return this.findOne({ deptName, parentId, delFlag: DEL_EXISTS });
  }

  countChildren(deptId: number): Promise<number> {
    return this.count({ parentId: deptId, delFlag: DEL_EXISTS });
  }

  countNormalChildren(deptId: number): Promise<number> {
    const where = withRaw(
      { delFlag: DEL_EXISTS, status: STATUS_NORMAL } as FilterQuery<Dept>,
      {
        sql: (alias) => `find_in_set(?, ${alias}.ancestors)`,
        params: [String(deptId)],
      },
    );
    return this.em.count(Dept, where);
  }

  countUsers(deptId: number): Promise<number> {
    return this.em.count(User, { dept: deptId, delFlag: DEL_EXISTS });
  }

  findChildren(deptId: number): Promise<Dept[]> {
    const where = withRaw(
      { delFlag: DEL_EXISTS } as FilterQuery<Dept>,
      {
        sql: (alias) => `find_in_set(?, ${alias}.ancestors)`,
        params: [String(deptId)],
      },
    );
    return this.find(where);
  }

  async add(input: DeptWrite): Promise<Dept> {
    const dept = this.create({
      parentId: input.parentId,
      ancestors: input.ancestors,
      deptName: input.deptName,
      orderNum: input.orderNum,
      leader: input.leader,
      phone: input.phone,
      email: input.email,
      status: input.status,
      delFlag: DEL_EXISTS,
      createBy: input.operatorName,
      createTime: new Date(),
      updateBy: '',
    });
    await this.em.flush();
    return dept;
  }

  async update(deptId: number, input: DeptWrite): Promise<boolean> {
    const dept = await this.findById(deptId);
    if (!dept) {
      return false;
    }
    dept.parentId = input.parentId;
    dept.ancestors = input.ancestors;
    dept.deptName = input.deptName;
    dept.orderNum = input.orderNum;
    dept.leader = input.leader;
    dept.phone = input.phone;
    dept.email = input.email;
    dept.status = input.status;
    dept.updateBy = input.operatorName;
    dept.updateTime = new Date();
    await this.em.flush();
    return true;
  }

  async updateChildrenAncestors(
    deptId: number,
    newAncestors: string,
    oldAncestors: string,
  ): Promise<void> {
    if (newAncestors === oldAncestors) {
      return;
    }
    const children = await this.findChildren(deptId);
    for (const child of children) {
      child.ancestors = child.ancestors.replace(oldAncestors, newAncestors);
    }
    if (children.length > 0) {
      await this.em.flush();
    }
  }

  async enableAncestors(ancestorIds: number[]): Promise<void> {
    const ids = ancestorIds.filter((id) => id > 0);
    if (ids.length === 0) {
      return;
    }
    await this.nativeUpdate(
      { deptId: { $in: ids }, delFlag: DEL_EXISTS },
      { status: STATUS_NORMAL },
    );
  }

  async updateOrders(
    pairs: Array<{ deptId: number; orderNum: number }>,
  ): Promise<void> {
    for (const pair of pairs) {
      await this.nativeUpdate(
        { deptId: pair.deptId, delFlag: DEL_EXISTS },
        { orderNum: pair.orderNum },
      );
    }
  }

  softDelete(deptId: number): Promise<number> {
    return this.nativeUpdate(
      { deptId, delFlag: DEL_EXISTS },
      { delFlag: DEL_DELETED },
    );
  }
}
