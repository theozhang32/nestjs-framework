import type { ExcelColumn } from '../../../common/excel/excel.types.js';
import type { JobLogView } from './job-log.mapper.js';

export const jobLogExportColumns: ExcelColumn<JobLogView>[] = [
  { header: '日志序号', key: 'jobLogId', width: 12 },
  { header: '任务名称', key: 'jobName', width: 20 },
  { header: '任务组名', key: 'jobGroup', width: 14 },
  { header: '调用目标字符串', key: 'invokeTarget', width: 40 },
  { header: '日志信息', key: 'jobMessage', width: 32 },
  {
    header: '执行状态',
    key: 'status',
    width: 12,
    converter: '0=正常,1=失败',
  },
  { header: '异常信息', key: 'exceptionInfo', width: 40 },
];
