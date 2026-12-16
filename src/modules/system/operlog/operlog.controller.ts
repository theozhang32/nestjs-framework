import {
  Controller,
  Delete,
  Get,
  Param,
  Query,
} from '@nestjs/common';
import { idListSchema } from '../../../common/schemas/ids.js';
import { OperLogService } from './operlog.service.js';
import {
  operLogListQuerySchema,
  type OperLogListQuery,
} from './operlog.schemas.js';

@Controller('monitor/operlog')
export class OperLogController {
  constructor(private readonly logs: OperLogService) {}

  @Get('list')
  list(@Query({ schema: operLogListQuerySchema }) query: OperLogListQuery) {
    return this.logs.list(query);
  }

  @Delete('clean')
  clean() {
    return this.logs.clean();
  }

  @Delete(':operIds')
  remove(@Param('operIds', { schema: idListSchema }) operIds: number[]) {
    return this.logs.remove(operIds);
  }
}
