import type { ExcelColumn } from '../../../common/excel/excel.types.js';
import type { RoleView } from './role.mapper.js';

export const roleExportColumns: ExcelColumn<RoleView>[] = [
  { header: '角色序号', key: 'roleId', width: 12 },
  { header: '角色名称', key: 'roleName', width: 16 },
  { header: '角色权限', key: 'roleKey', width: 16 },
  { header: '角色排序', key: 'roleSort', width: 10 },
  {
    header: '数据范围',
    key: 'dataScope',
    width: 22,
    converter:
      '1=所有数据权限,2=自定义数据权限,3=本部门数据权限,4=本部门及以下数据权限,5=仅本人数据权限',
  },
  {
    header: '角色状态',
    key: 'status',
    width: 10,
    converter: '0=正常,1=停用',
  },
];
