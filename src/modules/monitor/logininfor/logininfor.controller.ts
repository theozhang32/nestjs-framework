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
import { z } from 'zod';
import { idListSchema } from '../../../common/schemas/ids.js';
import {
  ajaxOkSchema,
  tableResultSchema,
} from '../../../common/schemas/swagger-response.js';
import { RequirePerm } from '../../auth/require-perm.js';
import { OperLog } from '../operlog/oper-log.decorator.js';
import { BusinessType } from '../operlog/oper-log.types.js';
import { LogininforService } from './logininfor.service.js';
import {
  logininforListQuerySchema,
  logininforViewSchema,
  type LogininforListQuery,
} from './logininfor.schemas.js';

const userNameSchema = z.string().trim().min(1).max(50).meta({
  description: '用户账号',
  example: 'admin',
});

@ApiTags('登录日志')
@Controller('monitor/logininfor')
export class LogininforController {
  constructor(private readonly logs: LogininforService) {}

  @ApiOperation({ summary: '分页查询登录日志' })
  @ApiOkResponse({
    description: '分页查询登录日志',
    standardSchema: tableResultSchema(logininforViewSchema),
  })
  @RequirePerm('monitor:logininfor:list')
  @Get('list')
  list(
    @Query({ schema: logininforListQuerySchema }) query: LogininforListQuery,
  ) {
    return this.logs.list(query);
  }

  @ApiOperation({ summary: '导出登录日志' })
  @ApiOkResponse({ description: '导出登录日志 Excel 文件' })
  @OperLog({ title: '登录日志', businessType: BusinessType.EXPORT })
  @RequirePerm('monitor:logininfor:export')
  @Post('export')
  @HttpCode(HttpStatus.OK)
  export(
    @Query({ schema: logininforListQuerySchema }) query: LogininforListQuery,
  ) {
    return this.logs.export(query);
  }

  @ApiOperation({ summary: '解锁用户' })
  @ApiOkResponse({ description: '解锁用户', standardSchema: ajaxOkSchema })
  @OperLog({ title: '账户解锁', businessType: BusinessType.OTHER })
  @RequirePerm('monitor:logininfor:unlock')
  @Get('unlock/:userName')
  unlock(@Param('userName', { schema: userNameSchema }) userName: string) {
    return this.logs.unlock(userName);
  }

  @ApiOperation({ summary: '清空登录日志' })
  @ApiOkResponse({ description: '清空登录日志', standardSchema: ajaxOkSchema })
  @OperLog({ title: '登录日志', businessType: BusinessType.CLEAN })
  @RequirePerm('monitor:logininfor:remove')
  @Delete('clean')
  clean() {
    return this.logs.clean();
  }

  @ApiOperation({ summary: '删除登录日志' })
  @ApiOkResponse({ description: '删除登录日志', standardSchema: ajaxOkSchema })
  @OperLog({ title: '登录日志', businessType: BusinessType.DELETE })
  @RequirePerm('monitor:logininfor:remove')
  @Delete(':infoIds')
  remove(@Param('infoIds', { schema: idListSchema }) infoIds: number[]) {
    return this.logs.remove(infoIds);
  }
}
