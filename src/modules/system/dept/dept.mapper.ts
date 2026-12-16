import { formatDateTime } from '../../../common/datetime.js';
import { Dept } from './dept.entity.js';

export type DeptView = {
  deptId: number;
  parentId: number;
  ancestors: string;
  deptName: string;
  orderNum: number;
  leader: string | null;
  phone: string | null;
  email: string | null;
  status: string;
  delFlag: string;
  createBy: string;
  createTime: string | null;
  updateBy: string;
  updateTime: string | null;
};

export function toDeptView(dept: Dept): DeptView {
  return {
    deptId: dept.deptId,
    parentId: dept.parentId,
    ancestors: dept.ancestors,
    deptName: dept.deptName,
    orderNum: dept.orderNum,
    leader: dept.leader ?? null,
    phone: dept.phone ?? null,
    email: dept.email ?? null,
    status: dept.status,
    delFlag: dept.delFlag,
    createBy: dept.createBy,
    createTime: formatDateTime(dept.createTime),
    updateBy: dept.updateBy,
    updateTime: formatDateTime(dept.updateTime),
  };
}
