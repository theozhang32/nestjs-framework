import {
  Controller,
  Delete,
  Get,
  Param,
  Query,
} from '@nestjs/common';
import { idListSchema } from '../../../common/schemas/ids.js';
import { LogininforService } from './logininfor.service.js';
import {
  logininforListQuerySchema,
  type LogininforListQuery,
} from './logininfor.schemas.js';
import { z } from 'zod';

const userNameSchema = z.string().trim().min(1).max(50);

@Controller('monitor/logininfor')
export class LogininforController {
  constructor(private readonly logs: LogininforService) {}

  @Get('list')
  list(
    @Query({ schema: logininforListQuerySchema }) query: LogininforListQuery,
  ) {
    return this.logs.list(query);
  }

  @Get('unlock/:userName')
  unlock(@Param('userName', { schema: userNameSchema }) userName: string) {
    return this.logs.unlock(userName);
  }

  @Delete('clean')
  clean() {
    return this.logs.clean();
  }

  @Delete(':infoIds')
  remove(@Param('infoIds', { schema: idListSchema }) infoIds: number[]) {
    return this.logs.remove(infoIds);
  }
}
