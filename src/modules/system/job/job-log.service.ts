import { Injectable, StreamableFile } from '@nestjs/common';
import { parseDateEnd, parseDateTime } from '../../../common/datetime.js';
import { excelFile, writeExcel } from '../../../common/excel/excel.js';
import { BizException } from '../../../common/errors/biz.exception.js';
import { GlobalErrorCodes } from '../../../common/errors/global-error-codes.js';
import { SystemErrorCodes } from '../error-codes.js';
import { jobLogExportColumns } from './job-log.excel.js';
import { toJobLogView, type JobLogView } from './job-log.mapper.js';
import { JobLogRepository } from './job-log.repository.js';
import { JobLogListQuery } from './job.schemas.js';

const EXPORT_PAGE_SIZE = 10_000;

@Injectable()
export class JobLogService {
  constructor(private readonly logs: JobLogRepository) {}

  /** 分页查询调度日志。 */
  async list(query: JobLogListQuery) {
    this.assertRange(query.beginTime, query.endTime);
    const [rows, total] = await this.logs.findPage(query);
    return { rows: rows.map(toJobLogView), total };
  }

  /** 导出调度日志。 */
  async export(query: JobLogListQuery): Promise<StreamableFile> {
    this.assertRange(query.beginTime, query.endTime);
    const [rows] = await this.logs.findPage({
      ...query,
      pageNum: 1,
      pageSize: EXPORT_PAGE_SIZE,
    });
    const buffer = await writeExcel(
      '调度日志',
      jobLogExportColumns,
      rows.map(toJobLogView),
    );
    return excelFile(buffer, '调度日志.xlsx');
  }

  /** 查询调度日志详情。 */
  async findOne(jobLogId: number): Promise<JobLogView> {
    const log = await this.logs.findById(jobLogId);
    if (!log) {
      throw new BizException(SystemErrorCodes.JOB_LOG_NOT_EXISTS);
    }
    return toJobLogView(log);
  }

  /** 删除调度日志。 */
  async remove(jobLogIds: number[]): Promise<void> {
    await this.logs.deleteByIds(jobLogIds);
  }

  /** 清空调度日志。 */
  async clean(): Promise<void> {
    await this.logs.clean();
  }

  private assertRange(begin?: string, end?: string) {
    try {
      if (begin) {
        parseDateTime(begin);
      }
      if (end) {
        parseDateEnd(end);
      }
    } catch {
      throw new BizException(GlobalErrorCodes.TIME_FORMAT_INVALID);
    }
  }
}
