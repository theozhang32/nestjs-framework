import {
  EntityManager,
  FilterQuery,
  UniqueConstraintViolationException,
} from '@mikro-orm/core';
import { EntityRepository } from '@mikro-orm/mysql';
import { parseDateEnd, parseDateTime } from '../../../common/datetime.js';
import { BizException } from '../../../common/errors/biz.exception.js';
import { SystemErrorCodes } from '../error-codes.js';
import { likeContains } from '../../../common/orm/like.js';
import { resolveOrder } from '../../../common/orm/order.js';
import { withRaw } from '../../../common/orm/raw-filter.js';
import { Dept } from '../dept/dept.entity.js';
import { Permission } from '../permission/permission.entity.js';
import { ScopeSql } from '../shared/data-scope.js';
import { DATA_SCOPE_SELF, DEL_EXISTS } from '../shared/status.js';
import { User } from '../user/user.entity.js';
import { UserRole } from '../user/user-role.entity.js';
import { Role } from './role.entity.js';
import { AllocatedUserQuery, RoleListQuery } from './role.schemas.js';

const ROLE_ORDER = [
  'roleId',
  'roleName',
  'roleKey',
  'roleSort',
  'createTime',
  'status',
] as const;

/** 角色资料。数据范围和权限不从这里写入。 */
export type RoleProfile = {
  roleName: string;
  roleKey: string;
  roleSort: number;
  status: string;
  remark: string | null;
  operatorName: string;
};

export class RoleRepository extends EntityRepository<Role> {
  /**
   * 按列表条件取出全部未删除角色，带上权限和自定义部门。
   * 分页在服务层按操作者上限过滤之后再切，避免一页里混进看不见的角色。
   */
  findMatching(query: RoleListQuery): Promise<Role[]> {
    return this.find(this.matchingWhere(query), {
      populate: ['permissions', 'depts'],
      orderBy: resolveOrder(query.orderByColumn, query.isAsc, ROLE_ORDER, {
        roleSort: 'asc',
        roleId: 'asc',
      }),
    });
  }

  findAllExisting(): Promise<Role[]> {
    return this.find(
      { delFlag: DEL_EXISTS },
      { orderBy: { roleSort: 'asc', roleId: 'asc' } },
    );
  }

  findById(roleId: number): Promise<Role | null> {
    return this.findOne(
      { roleId, delFlag: DEL_EXISTS },
      { populate: ['permissions', 'depts'] },
    );
  }

  findByIds(roleIds: number[]): Promise<Role[]> {
    if (roleIds.length === 0) {
      return Promise.resolve([]);
    }
    return this.find(
      {
        roleId: { $in: roleIds },
        delFlag: DEL_EXISTS,
      },
      { populate: ['permissions', 'depts'] },
    );
  }

  findByName(roleName: string): Promise<Role | null> {
    return this.findOne({ roleName, delFlag: DEL_EXISTS });
  }

  findByKey(roleKey: string): Promise<Role | null> {
    return this.findOne({ roleKey, delFlag: DEL_EXISTS });
  }

  countUsers(roleId: number): Promise<number> {
    return this.em.count(UserRole, { role: roleId });
  }

  countPermissions(permissionIds: number[]): Promise<number> {
    if (permissionIds.length === 0) {
      return Promise.resolve(0);
    }
    return this.em.count(Permission, {
      permissionId: { $in: [...new Set(permissionIds)] },
    });
  }

  countExistingUsers(userIds: number[]): Promise<number> {
    if (userIds.length === 0) {
      return Promise.resolve(0);
    }
    return this.em.count(User, {
      userId: { $in: [...new Set(userIds)] },
      delFlag: DEL_EXISTS,
    });
  }

  async rolesOfUser(userId: number): Promise<Role[]> {
    const links = await this.em.find(
      UserRole,
      { user: userId },
      { populate: ['role'] },
    );
    return links
      .map((link) => link.role)
      .filter((role) => role.delFlag === DEL_EXISTS);
  }

  findAllocatedUsers(
    query: AllocatedUserQuery,
    scope: ScopeSql | null,
  ): Promise<[User[], number]> {
    return this.findUsers(query, true, scope);
  }

  findUnallocatedUsers(
    query: AllocatedUserQuery,
    scope: ScopeSql | null,
  ): Promise<[User[], number]> {
    return this.findUsers(query, false, scope);
  }

  async add(input: RoleProfile): Promise<Role> {
    try {
      return await this.em.transactional(async (em) => {
        const role = em.create(Role, {
          roleName: input.roleName,
          roleKey: input.roleKey,
          isRoot: 0,
          roleSort: input.roleSort,
          dataScope: DATA_SCOPE_SELF,
          deptCheckStrictly: 1,
          status: input.status,
          delFlag: DEL_EXISTS,
          createBy: input.operatorName,
          createTime: new Date(),
          updateBy: '',
          remark: input.remark,
        });
        em.persist(role);
        await em.flush();
        return role;
      });
    } catch (error) {
      this.rethrowUnique(error);
    }
  }

  async update(roleId: number, input: RoleProfile): Promise<boolean> {
    try {
      return await this.em.transactional(async (em) => {
        const role = await em.findOne(Role, { roleId, delFlag: DEL_EXISTS });
        if (!role) {
          return false;
        }
        role.roleName = input.roleName;
        role.roleKey = input.roleKey;
        role.roleSort = input.roleSort;
        role.status = input.status;
        role.remark = input.remark;
        role.updateBy = input.operatorName;
        role.updateTime = new Date();
        await em.flush();
        return true;
      });
    } catch (error) {
      this.rethrowUnique(error);
    }
  }

  /** 全量覆盖角色的权限关联。 */
  async replacePermissions(
    roleId: number,
    permissionIds: number[],
  ): Promise<boolean> {
    return this.em.transactional(async (em) => {
      const role = await em.findOne(
        Role,
        { roleId, delFlag: DEL_EXISTS },
        { populate: ['permissions'] },
      );
      if (!role) {
        return false;
      }
      await this.applyPermissions(em, role, permissionIds);
      return true;
    });
  }

  async updateStatus(
    roleId: number,
    status: string,
    operatorName: string,
  ): Promise<boolean> {
    const affected = await this.nativeUpdate(
      { roleId, delFlag: DEL_EXISTS },
      { status, updateBy: operatorName, updateTime: new Date() },
    );
    return affected > 0;
  }

  async authDataScope(
    roleId: number,
    input: {
      dataScope: string;
      deptCheckStrictly: number;
      deptIds: number[];
      operatorName: string;
    },
  ): Promise<boolean> {
    return this.em.transactional(async (em) => {
      const role = await em.findOne(
        Role,
        { roleId, delFlag: DEL_EXISTS },
        { populate: ['depts'] },
      );
      if (!role) {
        return false;
      }
      role.dataScope = input.dataScope;
      role.deptCheckStrictly = input.deptCheckStrictly;
      role.updateBy = input.operatorName;
      role.updateTime = new Date();
      const depts =
        input.deptIds.length === 0
          ? []
          : await em.find(Dept, {
              deptId: { $in: input.deptIds },
              delFlag: DEL_EXISTS,
            });
      role.depts.set(depts);
      await em.flush();
      return true;
    });
  }

  async softDelete(roleIds: number[], operatorName: string): Promise<number> {
    return this.em.transactional(async (em) => {
      const roles = await em.find(
        Role,
        { roleId: { $in: roleIds }, delFlag: DEL_EXISTS },
        { populate: ['permissions', 'depts'] },
      );
      const now = new Date();
      for (const role of roles) {
        role.permissions.removeAll();
        role.depts.removeAll();
        role.delFlag = '2';
        role.updateBy = operatorName;
        role.updateTime = now;
      }
      await em.flush();
      return roles.length;
    });
  }

  async cancelUser(roleId: number, userId: number): Promise<number> {
    return this.em.nativeDelete(UserRole, { role: roleId, user: userId });
  }

  async cancelUsers(roleId: number, userIds: number[]): Promise<number> {
    if (userIds.length === 0) {
      return 0;
    }
    return this.em.nativeDelete(UserRole, {
      role: roleId,
      user: { $in: userIds },
    });
  }

  async grantUsers(roleId: number, userIds: number[]): Promise<number> {
    const uniqueIds = [...new Set(userIds)];
    if (uniqueIds.length === 0) {
      return 0;
    }
    return this.em.transactional(async (em) => {
      const existing = await em.find(
        UserRole,
        { role: roleId, user: { $in: uniqueIds } },
        { populate: ['user'] },
      );
      const have = new Set(existing.map((link) => link.user.userId));
      let created = 0;
      for (const userId of uniqueIds) {
        if (have.has(userId)) {
          continue;
        }
        em.persist(
          em.create(UserRole, {
            user: em.getReference(User, userId),
            role: em.getReference(Role, roleId),
          }),
        );
        created += 1;
      }
      await em.flush();
      return created;
    });
  }

  private findUsers(
    query: AllocatedUserQuery,
    allocated: boolean,
    scope: ScopeSql | null,
  ): Promise<[User[], number]> {
    let where: FilterQuery<User> = {
      delFlag: DEL_EXISTS,
      ...(query.userName
        ? { userName: { $like: likeContains(query.userName) } }
        : {}),
      ...(query.phonenumber
        ? { phonenumber: { $like: likeContains(query.phonenumber) } }
        : {}),
    };
    if (allocated) {
      where = { $and: [where, { roles: { roleId: query.roleId } }] };
    } else {
      where = withRaw(where, {
        sql: (alias) =>
          `${alias}.user_id not in (select user_id from sys_user_role where role_id = ?)`,
        params: [query.roleId],
      });
    }
    if (scope) {
      where = withRaw(where, scope);
    }
    return this.em.findAndCount(User, where, {
      populate: ['dept'],
      limit: query.pageSize,
      offset: (query.pageNum - 1) * query.pageSize,
      orderBy: { userId: 'asc' },
    });
  }

  private async applyPermissions(
    em: EntityManager,
    role: Role,
    permissionIds: number[],
  ): Promise<void> {
    const permissions =
      permissionIds.length === 0
        ? []
        : await em.find(Permission, {
            permissionId: { $in: permissionIds },
          });
    role.permissions.set(permissions);
    await em.flush();
  }

  private matchingWhere(query: RoleListQuery): FilterQuery<Role> {
    let where: FilterQuery<Role> = {
      delFlag: DEL_EXISTS,
      ...(query.roleName
        ? { roleName: { $like: likeContains(query.roleName) } }
        : {}),
      ...(query.roleKey
        ? { roleKey: { $like: likeContains(query.roleKey) } }
        : {}),
      ...(query.status ? { status: query.status } : {}),
    };
    const createTime = this.createTimeRange(query.beginTime, query.endTime);
    if (createTime) {
      where = { $and: [where, { createTime }] };
    }
    return where;
  }

  private createTimeRange(begin?: string, end?: string) {
    if (!begin && !end) {
      return undefined;
    }
    return {
      ...(begin ? { $gte: parseDateTime(begin) } : {}),
      ...(end ? { $lte: parseDateEnd(end) } : {}),
    };
  }

  private rethrowUnique(error: unknown): never {
    if (error instanceof UniqueConstraintViolationException) {
      throw new BizException(SystemErrorCodes.ROLE_NAME_OR_KEY_DUPLICATE);
    }
    throw error;
  }
}
