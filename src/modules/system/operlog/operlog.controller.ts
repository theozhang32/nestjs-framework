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
import { idListSchema } from '../../../common/schemas/ids.js';
import { RequirePerm } from '../../auth/require-perm.js';
import { OperLog } from './oper-log.decorator.js';
import { BusinessType } from './oper-log.types.js';
import { OperLogService } from './operlog.service.js';
import {
  operLogListQuerySchema,
  type OperLogListQuery,
} from './operlog.schemas.js';

@Controller('monitor/operlog')
export class OperLogController {
  constructor(private readonly logs: OperLogService) {}

  @RequirePerm('monitor:operlog:list')
  @Get('list')
  list(@Query({ schema: operLogListQuerySchema }) query: OperLogListQuery) {
    return this.logs.list(query);
  }

  @OperLog({ title: '操作日志', businessType: BusinessType.EXPORT })
  @RequirePerm('monitor:operlog:export')
  @Post('export')
  @HttpCode(HttpStatus.OK)
  export(@Query({ schema: operLogListQuerySchema }) query: OperLogListQuery) {
    return this.logs.export(query);
  }

  @OperLog({ title: '操作日志', businessType: BusinessType.CLEAN })
  @RequirePerm('monitor:operlog:remove')
  @Delete('clean')
  clean() {
    return this.logs.clean();
  }

  @OperLog({ title: '操作日志', businessType: BusinessType.DELETE })
  @RequirePerm('monitor:operlog:remove')
  @Delete(':operIds')
  remove(@Param('operIds', { schema: idListSchema }) operIds: number[]) {
    return this.logs.remove(operIds);
  }
}
