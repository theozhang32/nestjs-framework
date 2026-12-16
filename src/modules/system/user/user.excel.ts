import type { ExcelColumn } from '../../../common/excel/excel.types.js';
import type { UserView } from './user.mapper.js';

/** 导出行：在 UserView 上展开部门字段 */
export type UserExcelRow = UserView & {
  deptName: string;
  deptLeader: string;
};

export function toUserExcelRow(user: UserView): UserExcelRow {
  return {
    ...user,
    deptName: user.dept?.deptName ?? '',
    deptLeader: user.dept?.leader ?? '',
  };
}

/** 导出列（对齐若依 SysUser @Excel） */
export const userExportColumns: ExcelColumn<UserExcelRow>[] = [
  { header: '用户序号', key: 'userId', width: 12, mode: 'export' },
  { header: '登录名称', key: 'userName', width: 16 },
  { header: '用户名称', key: 'nickName', width: 16 },
  { header: '用户邮箱', key: 'email', width: 20 },
  { header: '手机号码', key: 'phonenumber', width: 14 },
  {
    header: '用户性别',
    key: 'sex',
    width: 10,
    converter: '0=男,1=女,2=未知',
  },
  {
    header: '账号状态',
    key: 'status',
    width: 10,
    converter: '0=正常,1=停用',
  },
  { header: '最后登录IP', key: 'loginIp', width: 16, mode: 'export' },
  { header: '最后登录时间', key: 'loginDate', width: 22, mode: 'export' },
  { header: '部门名称', key: 'deptName', width: 16, mode: 'export' },
  { header: '部门负责人', key: 'deptLeader', width: 14, mode: 'export' },
];

/** 导入 / 模板列 */
export const userImportColumns: ExcelColumn<Record<string, string>>[] = [
  { header: '部门编号', key: 'deptId', width: 12, mode: 'import' },
  { header: '登录名称', key: 'userName', width: 16 },
  { header: '用户名称', key: 'nickName', width: 16 },
  { header: '用户邮箱', key: 'email', width: 20 },
  { header: '手机号码', key: 'phonenumber', width: 14 },
  {
    header: '用户性别',
    key: 'sex',
    width: 10,
    converter: '0=男,1=女,2=未知',
  },
  {
    header: '账号状态',
    key: 'status',
    width: 10,
    converter: '0=正常,1=停用',
  },
];
