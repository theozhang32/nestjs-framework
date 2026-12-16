import { EntityManager, FilterQuery, ref } from '@mikro-orm/core';
import { EntityRepository } from '@mikro-orm/mysql';
import { parseDateEnd, parseDateTime } from '../../../common/datetime.js';
import { likeContains } from '../../../common/orm/like.js';
import { resolveOrder } from '../../../common/orm/order.js';
import { withRaw } from '../../../common/orm/raw-filter.js';
import { Dept } from '../dept/dept.entity.js';
import { Post } from '../post/post.entity.js';
import { Role } from '../role/role.entity.js';
import { ScopeSql } from '../shared/data-scope.js';
import { DEL_DELETED, DEL_EXISTS } from '../shared/status.js';
import { User } from './user.entity.js';

export type UserPageQuery = {
  pageNum: number;
  pageSize: number;
  isAsc: 'asc' | 'desc';
  orderByColumn?: string;
  userName?: string;
  phonenumber?: string;
  status?: string;
  deptId?: number;
  beginTime?: string;
  endTime?: string;
};

const USER_ORDER = [
  'userId',
  'userName',
  'nickName',
  'createTime',
  'status',
] as const;

export type UserWrite = {
  deptId: number | null;
  userName: string;
  nickName: string;
  email: string;
  phonenumber: string;
  sex: string;
  status: string;
  remark: string | null;
  password?: string;
  roleIds: number[];
  postIds: number[];
  operatorName: string;
};

export class UserRepository extends EntityRepository<User> {
  findPage(
    query: UserPageQuery,
    scope: ScopeSql | null,
    userId?: number,
  ): Promise<[User[], number]> {
    let where: FilterQuery<User> = {
      delFlag: DEL_EXISTS,
      ...(userId ? { userId } : {}),
      ...(query.userName
        ? { userName: { $like: likeContains(query.userName) } }
        : {}),
      ...(query.phonenumber
        ? { phonenumber: { $like: likeContains(query.phonenumber) } }
        : {}),
      ...(query.status ? { status: query.status } : {}),
    };
    const createTime = this.createTimeRange(query.beginTime, query.endTime);
    if (createTime) {
      where = { $and: [where, { createTime }] };
    }
    if (query.deptId) {
      where = withRaw(where, {
        sql: (alias) =>
          `(${alias}.dept_id = ? or ${alias}.dept_id in (select dept_id from sys_dept where find_in_set(?, ancestors)))`,
        params: [query.deptId, String(query.deptId)],
      });
    }
    if (scope) {
      where = withRaw(where, scope);
    }
    return this.findAndCount(where, {
      populate: ['dept'],
      limit: query.pageSize,
      offset: (query.pageNum - 1) * query.pageSize,
      orderBy: resolveOrder(query.orderByColumn, query.isAsc, USER_ORDER, {
        userId: 'desc',
      }),
    });
  }

  /** 在数据范围内还存在的用户 id。scope 为 null 时只排除已删除用户。 */
  async filterVisibleIds(
    userIds: number[],
    scope: ScopeSql | null,
  ): Promise<number[]> {
    const unique = [...new Set(userIds)];
    if (unique.length === 0) {
      return [];
    }
    const base: FilterQuery<User> = {
      userId: { $in: unique },
      delFlag: DEL_EXISTS,
    };
    const rows = await this.find(scope ? withRaw(base, scope) : base, {
      fields: ['userId'],
    });
    return rows.map((user) => user.userId);
  }

  findById(userId: number): Promise<User | null> {
    return this.findOne(
      { userId, delFlag: DEL_EXISTS },
      { populate: ['dept', 'roles', 'posts'] },
    );
  }

  findByUserName(userName: string): Promise<User | null> {
    return this.findOne(
      { userName, delFlag: DEL_EXISTS },
      { populate: ['dept', 'roles', 'posts'] },
    );
  }

  findByPhone(phonenumber: string): Promise<User | null> {
    if (!phonenumber) {
      return Promise.resolve(null);
    }
    return this.findOne({ phonenumber, delFlag: DEL_EXISTS });
  }

  findByEmail(email: string): Promise<User | null> {
    if (!email) {
      return Promise.resolve(null);
    }
    return this.findOne({ email, delFlag: DEL_EXISTS });
  }

  async add(input: UserWrite & { password: string }): Promise<User> {
    return this.em.transactional(async (em) => {
      const user = em.create(User, {
        userName: input.userName,
        nickName: input.nickName,
        userType: '00',
        email: input.email,
        phonenumber: input.phonenumber,
        sex: input.sex,
        avatar: '',
        password: input.password,
        status: input.status,
        delFlag: DEL_EXISTS,
        loginIp: '',
        createBy: input.operatorName,
        createTime: new Date(),
        updateBy: '',
        remark: input.remark,
        pwdUpdateDate: new Date(),
      });
      user.dept = input.deptId == null ? null : ref(Dept, input.deptId);
      em.persist(user);
      await em.flush();
      await this.applyLinks(em, user, input.roleIds, input.postIds);
      return user;
    });
  }

  async update(userId: number, input: UserWrite): Promise<boolean> {
    return this.em.transactional(async (em) => {
      const user = await em.findOne(
        User,
        { userId, delFlag: DEL_EXISTS },
        { populate: ['roles', 'posts'] },
      );
      if (!user) {
        return false;
      }
      user.dept = input.deptId == null ? null : ref(Dept, input.deptId);
      user.userName = input.userName;
      user.nickName = input.nickName;
      user.email = input.email;
      user.phonenumber = input.phonenumber;
      user.sex = input.sex;
      user.status = input.status;
      user.remark = input.remark;
      user.updateBy = input.operatorName;
      user.updateTime = new Date();
      if (input.password) {
        user.password = input.password;
        user.pwdUpdateDate = new Date();
      }
      await this.applyLinks(em, user, input.roleIds, input.postIds);
      return true;
    });
  }

  async replaceRoles(userId: number, roleIds: number[]): Promise<boolean> {
    return this.em.transactional(async (em) => {
      const user = await em.findOne(
        User,
        { userId, delFlag: DEL_EXISTS },
        { populate: ['roles'] },
      );
      if (!user) {
        return false;
      }
      const roles =
        roleIds.length === 0
          ? []
          : await em.find(Role, {
              roleId: { $in: roleIds },
              delFlag: DEL_EXISTS,
            });
      user.roles.set(roles);
      user.updateTime = new Date();
      await em.flush();
      return true;
    });
  }

  async updateStatus(
    userId: number,
    status: string,
    operatorName: string,
  ): Promise<boolean> {
    const affected = await this.nativeUpdate(
      { userId, delFlag: DEL_EXISTS },
      { status, updateBy: operatorName, updateTime: new Date() },
    );
    return affected > 0;
  }

  async resetPassword(
    userId: number,
    password: string,
    operatorName: string,
  ): Promise<boolean> {
    const affected = await this.nativeUpdate(
      { userId, delFlag: DEL_EXISTS },
      {
        password,
        pwdUpdateDate: new Date(),
        updateBy: operatorName,
        updateTime: new Date(),
      },
    );
    return affected > 0;
  }

  async updateAvatar(userId: number, avatar: string): Promise<boolean> {
    const affected = await this.nativeUpdate(
      { userId, delFlag: DEL_EXISTS },
      { avatar, updateTime: new Date() },
    );
    return affected > 0;
  }

  async updateProfile(
    userId: number,
    input: {
      nickName: string;
      email: string;
      phonenumber: string;
      sex: string;
    },
  ): Promise<boolean> {
    const affected = await this.nativeUpdate(
      { userId, delFlag: DEL_EXISTS },
      {
        nickName: input.nickName,
        email: input.email,
        phonenumber: input.phonenumber,
        sex: input.sex,
        updateTime: new Date(),
      },
    );
    return affected > 0;
  }

  async updateLogin(userId: number, loginIp: string, loginDate: Date): Promise<void> {
    await this.nativeUpdate(
      { userId, delFlag: DEL_EXISTS },
      { loginIp, loginDate },
    );
  }

  async softDelete(userIds: number[], operatorName: string): Promise<number> {
    return this.em.transactional(async (em) => {
      const users = await em.find(
        User,
        { userId: { $in: userIds }, delFlag: DEL_EXISTS },
        { populate: ['roles', 'posts'] },
      );
      const now = new Date();
      for (const user of users) {
        user.roles.removeAll();
        user.posts.removeAll();
        user.delFlag = DEL_DELETED;
        user.updateBy = operatorName;
        user.updateTime = now;
      }
      await em.flush();
      return users.length;
    });
  }

  private async applyLinks(
    em: EntityManager,
    user: User,
    roleIds: number[],
    postIds: number[],
  ): Promise<void> {
    const roles =
      roleIds.length === 0
        ? []
        : await em.find(Role, {
            roleId: { $in: roleIds },
            delFlag: DEL_EXISTS,
          });
    const posts =
      postIds.length === 0
        ? []
        : await em.find(Post, { postId: { $in: postIds } });
    user.roles.set(roles);
    user.posts.set(posts);
    await em.flush();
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
}
