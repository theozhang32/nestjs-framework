import type { ExcelColumn } from '../../../common/excel/excel.types.js';
import type { OperLogView } from './operlog.mapper.js';

export const operLogExportColumns: ExcelColumn<OperLogView>[] = [
  { header: '操作序号', key: 'operId', width: 12 },
  { header: '操作模块', key: 'title', width: 16 },
  {
    header: '业务类型',
    key: 'businessType',
    width: 12,
    converter:
      '0=其它,1=新增,2=修改,3=删除,4=授权,5=导出,6=导入,7=强退,8=生成代码,9=清空数据',
  },
  { header: '请求方法', key: 'method', width: 28 },
  { header: '请求方式', key: 'requestMethod', width: 10 },
  {
    header: '操作类别',
    key: 'operatorType',
    width: 12,
    converter: '0=其它,1=后台用户,2=手机端用户',
  },
  { header: '操作人员', key: 'operName', width: 12 },
  { header: '部门名称', key: 'deptName', width: 14 },
  { header: '请求地址', key: 'operUrl', width: 24 },
  { header: '操作地址', key: 'operIp', width: 14 },
  { header: '操作地点', key: 'operLocation', width: 14 },
  { header: '请求参数', key: 'operParam', width: 24 },
  { header: '返回参数', key: 'jsonResult', width: 24 },
  {
    header: '状态',
    key: 'status',
    width: 10,
    converter: '0=正常,1=异常',
  },
  { header: '错误消息', key: 'errorMsg', width: 20 },
  { header: '操作时间', key: 'operTime', width: 22 },
  {
    header: '消耗时间',
    key: 'costTime',
    width: 12,
    exportValue: (row) => `${row.costTime}毫秒`,
  },
];
