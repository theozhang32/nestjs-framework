import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { idListSchema, idSchema } from '../../../common/schemas/ids.js';
import { RequirePerm } from '../../auth/require-perm.js';
import { OperLog } from '../operlog/oper-log.decorator.js';
import { BusinessType } from '../operlog/oper-log.types.js';
import { JobLogService } from './job-log.service.js';
import { jobLogListQuerySchema, type JobLogListQuery } from './job.schemas.js';

@Controller('monitor/jobLog')
export class JobLogController {
  constructor(private readonly logs: JobLogService) {}

  @RequirePerm('monitor:job:list')
  @Get('list')
  list(@Query({ schema: jobLogListQuerySchema }) query: JobLogListQuery) {
    return this.logs.list(query);
  }

  @OperLog({ title: '任务调度日志', businessType: BusinessType.EXPORT })
  @RequirePerm('monitor:job:export')
  @Post('export')
  @HttpCode(HttpStatus.OK)
  export(@Query({ schema: jobLogListQuerySchema }) query: JobLogListQuery) {
    return this.logs.export(query);
  }

  @OperLog({ title: '调度日志', businessType: BusinessType.CLEAN })
  @RequirePerm('monitor:job:remove')
  @Delete('clean')
  clean() {
    return this.logs.clean();
  }

  @RequirePerm('monitor:job:query')
  @Get(':jobLogId')
  findOne(@Param('jobLogId', { schema: idSchema }) jobLogId: number) {
    return this.logs.findOne(jobLogId);
  }

  @OperLog({ title: '定时任务调度日志', businessType: BusinessType.DELETE })
  @RequirePerm('monitor:job:remove')
  @Delete(':jobLogIds')
  remove(@Param('jobLogIds', { schema: idListSchema }) jobLogIds: number[]) {
    return this.logs.remove(jobLogIds);
  }
}
