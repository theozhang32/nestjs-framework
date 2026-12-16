import { PasswordHasher } from '@nestjs/authentication';
import { EntityManager } from '@mikro-orm/core';
import { Dept } from '../../src/modules/system/dept/dept.entity.js';
import { Permission } from '../../src/modules/system/permission/permission.entity.js';
import { Post } from '../../src/modules/system/post/post.entity.js';
import { Role } from '../../src/modules/system/role/role.entity.js';
import { Route } from '../../src/modules/system/route/route.entity.js';
import { User } from '../../src/modules/system/user/user.entity.js';
import { DEL_EXISTS } from '../../src/modules/system/shared/status.js';

const seedHasher = new PasswordHasher({ logN: 10 });

export type SystemSeed = {
  admin: User;
  commonUser: User;
  rootRole: Role;
  commonRole: Role;
  userListPerm: Permission;
  userAddPerm: Permission;
  dept: Dept;
  post: Post;
  groupRoute: Route;
  pageRoute: Route;
};

/** 写入权限体系最小闭环数据，供 e2e 串联校验。 */
export async function seedSystem(em: EntityManager): Promise<SystemSeed> {
  const now = new Date();
  const [adminPassword, ryPassword] = await Promise.all([
    seedHasher.hash('admin123'),
    seedHasher.hash('ry123'),
  ]);

  const dept = em.create(Dept, {
    parentId: 0,
    ancestors: '0',
    deptName: '测试总部',
    orderNum: 0,
    leader: null,
    phone: null,
    email: null,
    status: '0',
    delFlag: DEL_EXISTS,
    createBy: 'seed',
    createTime: now,
    updateBy: '',
  });

  const post = em.create(Post, {
    postCode: 'ceo',
    postName: '董事长',
    postSort: 1,
    status: '0',
    createBy: 'seed',
    createTime: now,
    updateBy: '',
    remark: null,
  });

  const userListPerm = em.create(Permission, {
    code: 'system:user:list',
    name: '用户查询',
    status: '0',
  });
  const userAddPerm = em.create(Permission, {
    code: 'system:user:add',
    name: '用户新增',
    status: '0',
  });

  const rootRole = em.create(Role, {
    roleName: '超级管理员',
    roleKey: 'admin',
    isRoot: 1,
    roleSort: 1,
    dataScope: '1',
    deptCheckStrictly: 1,
    status: '0',
    delFlag: DEL_EXISTS,
    createBy: 'seed',
    createTime: now,
    updateBy: '',
    remark: null,
  });
  const commonRole = em.create(Role, {
    roleName: '普通角色',
    roleKey: 'common',
    isRoot: 0,
    roleSort: 2,
    dataScope: '1',
    deptCheckStrictly: 1,
    status: '0',
    delFlag: DEL_EXISTS,
    createBy: 'seed',
    createTime: now,
    updateBy: '',
    remark: null,
  });

  const admin = em.create(User, {
    userName: 'admin',
    nickName: '管理员',
    userType: '00',
    email: 'admin@test.local',
    phonenumber: '13800000001',
    sex: '0',
    avatar: '',
    password: adminPassword,
    status: '0',
    delFlag: DEL_EXISTS,
    loginIp: '',
    createBy: 'seed',
    createTime: now,
    updateBy: '',
    remark: null,
  });
  admin.dept = dept;

  const commonUser = em.create(User, {
    userName: 'ry',
    nickName: '若依',
    userType: '00',
    email: 'ry@test.local',
    phonenumber: '13800000002',
    sex: '0',
    avatar: '',
    password: ryPassword,
    status: '0',
    delFlag: DEL_EXISTS,
    loginIp: '',
    createBy: 'seed',
    createTime: now,
    updateBy: '',
    remark: null,
  });
  commonUser.dept = dept;

  em.persist([
    dept,
    post,
    userListPerm,
    userAddPerm,
    rootRole,
    commonRole,
    admin,
    commonUser,
  ]);
  await em.flush();

  commonRole.permissions.add(userListPerm);
  admin.roles.add(rootRole);
  commonUser.roles.add(commonRole);
  commonUser.posts.add(post);
  await em.flush();

  const groupRoute = em.create(Route, {
    parentId: 0,
    routeType: 'group',
    name: 'System',
    path: 'system',
    component: null,
    title: '系统管理',
    icon: 'system',
    orderNum: 1,
    hideInMenu: 0,
    status: '0',
  });
  em.persist(groupRoute);
  await em.flush();

  const pageRoute = em.create(Route, {
    parentId: groupRoute.routeId,
    routeType: 'page',
    name: 'User',
    path: 'user',
    component: 'system/user/index',
    title: '用户管理',
    icon: 'user',
    orderNum: 1,
    hideInMenu: 0,
    status: '0',
  });
  pageRoute.permission = userListPerm;
  em.persist(pageRoute);
  await em.flush();

  return {
    admin,
    commonUser,
    rootRole,
    commonRole,
    userListPerm,
    userAddPerm,
    dept,
    post,
    groupRoute,
    pageRoute,
  };
}
