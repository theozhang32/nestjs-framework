import { formatDateTime } from '../../../common/datetime.js';
import { Dept } from '../dept/dept.entity.js';
import { Post } from '../post/post.entity.js';
import { Role } from '../role/role.entity.js';
import { User } from './user.entity.js';

export type DeptBrief = {
  deptId: number;
  deptName: string;
  leader: string | null;
};

export type RoleBrief = {
  roleId: number;
  roleName: string;
  roleKey: string;
  isRoot: number;
  status: string;
};

export type PostBrief = {
  postId: number;
  postCode: string;
  postName: string;
  postSort: number;
  status: string;
};

export type UserView = {
  userId: number;
  deptId: number | null;
  userName: string;
  nickName: string;
  userType: string;
  email: string;
  phonenumber: string;
  sex: string;
  avatar: string;
  status: string;
  delFlag: string;
  loginIp: string;
  loginDate: string | null;
  pwdUpdateDate: string | null;
  createBy: string;
  createTime: string | null;
  updateBy: string;
  updateTime: string | null;
  remark: string | null;
  dept: DeptBrief | null;
  roles?: RoleBrief[];
  posts?: PostBrief[];
};

export function toUserView(user: User, withLinks = false): UserView {
  const dept = readDept(user);
  const view: UserView = {
    userId: user.userId,
    deptId: dept?.deptId ?? null,
    userName: user.userName,
    nickName: user.nickName,
    userType: user.userType,
    email: user.email,
    phonenumber: user.phonenumber,
    sex: user.sex,
    avatar: user.avatar,
    status: user.status,
    delFlag: user.delFlag,
    loginIp: user.loginIp,
    loginDate: formatDateTime(user.loginDate),
    pwdUpdateDate: formatDateTime(user.pwdUpdateDate),
    createBy: user.createBy,
    createTime: formatDateTime(user.createTime),
    updateBy: user.updateBy,
    updateTime: formatDateTime(user.updateTime),
    remark: user.remark ?? null,
    dept,
  };
  if (withLinks) {
    view.roles = user.roles.getItems().map(toRoleBrief);
    view.posts = user.posts.getItems().map(toPostBrief);
  }
  return view;
}

export function toRoleBrief(role: Role): RoleBrief {
  return {
    roleId: role.roleId,
    roleName: role.roleName,
    roleKey: role.roleKey,
    isRoot: role.isRoot,
    status: role.status,
  };
}

export function toPostBrief(post: Post): PostBrief {
  return {
    postId: post.postId,
    postCode: post.postCode,
    postName: post.postName,
    postSort: post.postSort,
    status: post.status,
  };
}

function readDept(user: User): DeptBrief | null {
  if (!user.dept?.isInitialized()) {
    return null;
  }
  const dept: Dept = user.dept.unwrap();
  return {
    deptId: dept.deptId,
    deptName: dept.deptName,
    leader: dept.leader ?? null,
  };
}
