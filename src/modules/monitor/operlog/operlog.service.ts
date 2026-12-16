import { MikroORM, RequestContext } from '@mikro-orm/core';
import { Injectable, StreamableFile } from '@nestjs/common';
import { parseDateEnd, parseDateTime } from '../../../common/datetime.js';
import { excelFile, writeExcel } from '../../../common/excel/excel.js';
import { BizException } from '../../../common/errors/biz.exception.js';
import { GlobalErrorCodes } from '../../../common/errors/global-error-codes.js';
import type { OperLogWrite } from './oper-log.types.js';
import { operLogExportColumns } from './operlog.excel.js';
import { toOperLogView } from './operlog.mapper.js';
import { OperLogRepository } from './operlog.repository.js';
import { OperLogListQuery } from './operlog.schemas.js';

const EXPORT_PAGE_SIZE = 10_000;

@Injectable()
export class OperLogService {
  constructor(
    private readonly orm: MikroORM,
    private readonly logs: OperLogRepository,
  ) {}

  /** 分页查询操作日志。 */
  async list(query: OperLogListQuery) {
    this.assertRange(query.beginTime, query.endTime);
    const [rows, total] = await this.logs.findPage(query);
    return { rows: rows.map(toOperLogView), total };
  }

  /** 导出操作日志。 */
  async export(query: OperLogListQuery): Promise<StreamableFile> {
    this.assertRange(query.beginTime, query.endTime);
    const [rows] = await this.logs.findPage({
      ...query,
      pageNum: 1,
      pageSize: EXPORT_PAGE_SIZE,
    });
    const buffer = await writeExcel(
      '操作日志',
      operLogExportColumns,
      rows.map(toOperLogView),
    );
    return excelFile(buffer, '操作日志.xlsx');
  }

  /** 删除操作日志。 */
  async remove(operIds: number[]): Promise<void> {
    await this.logs.deleteByIds(operIds);
  }

  /** 清空操作日志。 */
  async clean(): Promise<void> {
    await this.logs.clean();
  }

  /** 异步落库；失败不向上抛，避免拖垮主请求。 */
  async record(input: OperLogWrite): Promise<void> {
    await RequestContext.create(this.orm.em, async () => {
      await this.logs.add(input);
    });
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
