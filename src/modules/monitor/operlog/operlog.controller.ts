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
import { idListSchema } from '../../../common/schemas/ids.js';
import {
  ajaxOkSchema,
  tableResultSchema,
} from '../../../common/schemas/swagger-response.js';
import { RequirePerm } from '../../auth/require-perm.js';
import { OperLog } from './oper-log.decorator.js';
import { BusinessType } from './oper-log.types.js';
import { OperLogService } from './operlog.service.js';
import {
  operLogListQuerySchema,
  operLogViewSchema,
  type OperLogListQuery,
} from './operlog.schemas.js';

@ApiTags('操作日志')
@Controller('monitor/operlog')
export class OperLogController {
  constructor(private readonly logs: OperLogService) {}

  @ApiOperation({ summary: '分页查询操作日志' })
  @ApiOkResponse({
    description: '分页查询操作日志',
    standardSchema: tableResultSchema(operLogViewSchema),
  })
  @RequirePerm('monitor:operlog:list')
  @Get('list')
  list(@Query({ schema: operLogListQuerySchema }) query: OperLogListQuery) {
    return this.logs.list(query);
  }

  @ApiOperation({ summary: '导出操作日志' })
  @ApiOkResponse({ description: '导出操作日志 Excel 文件' })
  @OperLog({ title: '操作日志', businessType: BusinessType.EXPORT })
  @RequirePerm('monitor:operlog:export')
  @Post('export')
  @HttpCode(HttpStatus.OK)
  export(@Query({ schema: operLogListQuerySchema }) query: OperLogListQuery) {
    return this.logs.export(query);
  }

  @ApiOperation({ summary: '清空操作日志' })
  @ApiOkResponse({ description: '清空操作日志', standardSchema: ajaxOkSchema })
  @OperLog({ title: '操作日志', businessType: BusinessType.CLEAN })
  @RequirePerm('monitor:operlog:remove')
  @Delete('clean')
  clean() {
    return this.logs.clean();
  }

  @ApiOperation({ summary: '删除操作日志' })
  @ApiOkResponse({ description: '删除操作日志', standardSchema: ajaxOkSchema })
  @OperLog({ title: '操作日志', businessType: BusinessType.DELETE })
  @RequirePerm('monitor:operlog:remove')
  @Delete(':operIds')
  remove(@Param('operIds', { schema: idListSchema }) operIds: number[]) {
    return this.logs.remove(operIds);
  }
}
