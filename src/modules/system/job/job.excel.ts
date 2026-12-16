import type { ExcelColumn } from '../../../common/excel/excel.types.js';
import type { JobView } from './job.mapper.js';

export const jobExportColumns: ExcelColumn<JobView>[] = [
  { header: '任务序号', key: 'jobId', width: 12 },
  { header: '任务名称', key: 'jobName', width: 20 },
  { header: '任务组名', key: 'jobGroup', width: 14 },
  { header: '调用目标字符串', key: 'invokeTarget', width: 40 },
  { header: '执行表达式 ', key: 'cronExpression', width: 24 },
  {
    header: '计划策略 ',
    key: 'misfirePolicy',
    width: 18,
    converter: '0=默认,1=立即触发执行,2=触发一次执行,3=不触发立即执行',
  },
  {
    header: '并发执行',
    key: 'concurrent',
    width: 12,
    converter: '0=允许,1=禁止',
  },
  {
    header: '任务状态',
    key: 'status',
    width: 12,
    converter: '0=正常,1=暂停',
  },
];
