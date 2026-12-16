import type { ExcelColumn } from '../../../common/excel/excel.types.js';
import type { LogininforView } from './logininfor.mapper.js';

export const logininforExportColumns: ExcelColumn<LogininforView>[] = [
  { header: '序号', key: 'infoId', width: 12 },
  { header: '用户账号', key: 'userName', width: 16 },
  {
    header: '登录状态',
    key: 'status',
    width: 10,
    converter: '0=成功,1=失败',
  },
  { header: '登录地址', key: 'ipaddr', width: 16 },
  { header: '登录地点', key: 'loginLocation', width: 16 },
  { header: '浏览器', key: 'browser', width: 14 },
  { header: '操作系统', key: 'os', width: 14 },
  { header: '提示消息', key: 'msg', width: 24 },
  { header: '访问时间', key: 'loginTime', width: 22 },
];
