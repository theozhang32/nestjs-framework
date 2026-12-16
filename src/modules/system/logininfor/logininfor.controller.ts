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
import { OperLog } from '../operlog/oper-log.decorator.js';
import { BusinessType } from '../operlog/oper-log.types.js';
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

  @RequirePerm('monitor:logininfor:list')
  @Get('list')
  list(
    @Query({ schema: logininforListQuerySchema }) query: LogininforListQuery,
  ) {
    return this.logs.list(query);
  }

  @OperLog({ title: '登录日志', businessType: BusinessType.EXPORT })
  @RequirePerm('monitor:logininfor:export')
  @Post('export')
  @HttpCode(HttpStatus.OK)
  export(
    @Query({ schema: logininforListQuerySchema }) query: LogininforListQuery,
  ) {
    return this.logs.export(query);
  }

  @OperLog({ title: '账户解锁', businessType: BusinessType.OTHER })
  @RequirePerm('monitor:logininfor:unlock')
  @Get('unlock/:userName')
  unlock(@Param('userName', { schema: userNameSchema }) userName: string) {
    return this.logs.unlock(userName);
  }

  @OperLog({ title: '登录日志', businessType: BusinessType.CLEAN })
  @RequirePerm('monitor:logininfor:remove')
  @Delete('clean')
  clean() {
    return this.logs.clean();
  }

  @OperLog({ title: '登录日志', businessType: BusinessType.DELETE })
  @RequirePerm('monitor:logininfor:remove')
  @Delete(':infoIds')
  remove(@Param('infoIds', { schema: idListSchema }) infoIds: number[]) {
    return this.logs.remove(infoIds);
  }
}
