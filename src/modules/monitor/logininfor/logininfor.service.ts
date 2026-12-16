import { Injectable, StreamableFile } from '@nestjs/common';
import { parseDateEnd, parseDateTime } from '../../../common/datetime.js';
import { excelFile, writeExcel } from '../../../common/excel/excel.js';
import { BizException } from '../../../common/errors/biz.exception.js';
import { GlobalErrorCodes } from '../../../common/errors/global-error-codes.js';
import { SystemCache } from '../../system/shared/system-cache.js';
import { logininforExportColumns } from './logininfor.excel.js';
import { toLogininforView } from './logininfor.mapper.js';
import { LogininforRepository } from './logininfor.repository.js';
import { LogininforListQuery } from './logininfor.schemas.js';

const EXPORT_PAGE_SIZE = 10_000;

@Injectable()
export class LogininforService {
  constructor(
    private readonly logs: LogininforRepository,
    private readonly cache: SystemCache,
  ) {}

  /** 分页查询登录日志。 */
  async list(query: LogininforListQuery) {
    this.assertRange(query.beginTime, query.endTime);
    const [rows, total] = await this.logs.findPage(query);
    return { rows: rows.map(toLogininforView), total };
  }

  /** 导出登录日志。 */
  async export(query: LogininforListQuery): Promise<StreamableFile> {
    this.assertRange(query.beginTime, query.endTime);
    const [rows] = await this.logs.findPage({
      ...query,
      pageNum: 1,
      pageSize: EXPORT_PAGE_SIZE,
    });
    const buffer = await writeExcel(
      '登录日志',
      logininforExportColumns,
      rows.map(toLogininforView),
    );
    return excelFile(buffer, '登录日志.xlsx');
  }

  /** 删除登录日志。 */
  async remove(infoIds: number[]): Promise<void> {
    await this.logs.deleteByIds(infoIds);
  }

  /** 清空登录日志。 */
  async clean(): Promise<void> {
    await this.logs.clean();
  }

  /** 解锁用户，清除密码错误次数。 */
  async unlock(userName: string): Promise<void> {
    await this.cache.clearPwdErrCnt(userName);
  }

  /** 登录成功/失败异步落库用；不抛给调用方。 */
  async record(input: {
    userName: string;
    status: '0' | '1';
    msg: string;
    ipaddr: string;
    browser?: string;
    os?: string;
  }): Promise<void> {
    await this.logs.add(input);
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
