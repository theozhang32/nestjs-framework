import { formatDateTime } from '../../../common/datetime.js';
import { Role } from './role.entity.js';

export type RoleView = {
  roleId: number;
  roleName: string;
  roleKey: string;
  isRoot: number;
  roleSort: number;
  dataScope: string;
  deptCheckStrictly: number;
  status: string;
  delFlag: string;
  createBy: string;
  createTime: string | null;
  updateBy: string;
  updateTime: string | null;
  remark: string | null;
  permissionIds?: number[];
  deptIds?: number[];
};

export function toRoleView(role: Role, withLinks = false): RoleView {
  const view: RoleView = {
    roleId: role.roleId,
    roleName: role.roleName,
    roleKey: role.roleKey,
    isRoot: role.isRoot,
    roleSort: role.roleSort,
    dataScope: role.dataScope,
    deptCheckStrictly: role.deptCheckStrictly,
    status: role.status,
    delFlag: role.delFlag,
    createBy: role.createBy,
    createTime: formatDateTime(role.createTime),
    updateBy: role.updateBy,
    updateTime: formatDateTime(role.updateTime),
    remark: role.remark ?? null,
  };
  if (withLinks) {
    view.permissionIds = role.permissions.getItems().map((item) => item.permissionId);
    view.deptIds = role.depts.getItems().map((item) => item.deptId);
  }
  return view;
}
