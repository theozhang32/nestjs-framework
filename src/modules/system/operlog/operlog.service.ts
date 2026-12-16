import { Injectable } from '@nestjs/common';
import { parseDateEnd, parseDateTime } from '../../../common/datetime.js';
import { BizException } from '../../../common/errors/biz.exception.js';
import { toOperLogView } from './operlog.mapper.js';
import { OperLogRepository } from './operlog.repository.js';
import { OperLogListQuery } from './operlog.schemas.js';

@Injectable()
export class OperLogService {
  constructor(private readonly logs: OperLogRepository) {}

  async list(query: OperLogListQuery) {
    this.assertRange(query.beginTime, query.endTime);
    const [rows, total] = await this.logs.findPage(query);
    return { rows: rows.map(toOperLogView), total };
  }

  async remove(operIds: number[]): Promise<void> {
    await this.logs.deleteByIds(operIds);
  }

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
      throw new BizException('时间格式不正确', 400);
    }
  }
}
