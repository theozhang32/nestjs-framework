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
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { idListSchema, idSchema } from '../../../common/schemas/ids.js';
import {
  ajaxOkSchema,
  ajaxResultSchema,
  tableResultSchema,
} from '../../../common/schemas/swagger-response.js';
import { RequirePerm } from '../../auth/require-perm.js';
import { OperLog } from '../../monitor/operlog/oper-log.decorator.js';
import { BusinessType } from '../../monitor/operlog/oper-log.types.js';
import { JobLogService } from './job-log.service.js';
import {
  jobLogListQuerySchema,
  jobLogViewSchema,
  type JobLogListQuery,
} from './job.schemas.js';

@ApiTags('调度日志')
@Controller('monitor/jobLog')
export class JobLogController {
  constructor(private readonly logs: JobLogService) {}

  @ApiOperation({ summary: '分页查询调度日志' })
  @ApiOkResponse({
    description: '分页查询调度日志',
    standardSchema: tableResultSchema(jobLogViewSchema),
  })
  @RequirePerm('system:job:list')
  @Get('list')
  list(@Query({ schema: jobLogListQuerySchema }) query: JobLogListQuery) {
    return this.logs.list(query);
  }

  @ApiOperation({ summary: '导出调度日志' })
  @ApiOkResponse({ description: '导出调度日志 Excel 文件' })
  @OperLog({ title: '任务调度日志', businessType: BusinessType.EXPORT })
  @RequirePerm('system:job:export')
  @Post('export')
  @HttpCode(HttpStatus.OK)
  export(@Query({ schema: jobLogListQuerySchema }) query: JobLogListQuery) {
    return this.logs.export(query);
  }

  @ApiOperation({ summary: '清空调度日志' })
  @ApiOkResponse({ description: '清空调度日志', standardSchema: ajaxOkSchema })
  @OperLog({ title: '调度日志', businessType: BusinessType.CLEAN })
  @RequirePerm('system:job:remove')
  @Delete('clean')
  clean() {
    return this.logs.clean();
  }

  @ApiOperation({ summary: '查询调度日志详情' })
  @ApiOkResponse({
    description: '查询调度日志详情',
    standardSchema: ajaxResultSchema(jobLogViewSchema),
  })
  @RequirePerm('system:job:query')
  @Get(':jobLogId')
  findOne(@Param('jobLogId', { schema: idSchema }) jobLogId: number) {
    return this.logs.findOne(jobLogId);
  }

  @ApiOperation({ summary: '删除调度日志' })
  @ApiOkResponse({ description: '删除调度日志', standardSchema: ajaxOkSchema })
  @OperLog({ title: '定时任务调度日志', businessType: BusinessType.DELETE })
  @RequirePerm('system:job:remove')
  @Delete(':jobLogIds')
  remove(@Param('jobLogIds', { schema: idListSchema }) jobLogIds: number[]) {
    return this.logs.remove(jobLogIds);
  }
}
