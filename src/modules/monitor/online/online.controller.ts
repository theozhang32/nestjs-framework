import { Controller, Delete, Get, Param, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  ajaxOkSchema,
  tableResultSchema,
} from '../../../common/schemas/swagger-response.js';
import { RequirePerm } from '../../auth/require-perm.js';
import { OperLog } from '../../system/operlog/oper-log.decorator.js';
import { BusinessType } from '../../system/operlog/oper-log.types.js';
import { OnlineService } from './online.service.js';
import {
  onlineListQuerySchema,
  onlineViewSchema,
  tokenIdSchema,
  type OnlineListQuery,
} from './online.schemas.js';

@ApiTags('在线用户')
@Controller('monitor/online')
export class OnlineController {
  constructor(private readonly online: OnlineService) {}

  @RequirePerm('monitor:online:list')
  @Get('list')
  @ApiOperation({ summary: '查询在线用户' })
  @ApiOkResponse({
    description: '返回在线用户列表',
    standardSchema: tableResultSchema(onlineViewSchema),
  })
  list(@Query({ schema: onlineListQuerySchema }) query: OnlineListQuery) {
    return this.online.list(query);
  }

  @OperLog({ title: '在线用户', businessType: BusinessType.FORCE })
  @RequirePerm('monitor:online:forceLogout')
  @Delete(':tokenId')
  @ApiOperation({ summary: '强制退出' })
  @ApiOkResponse({ description: '操作成功', standardSchema: ajaxOkSchema })
  forceLogout(@Param('tokenId', { schema: tokenIdSchema }) tokenId: string) {
    return this.online.forceLogout(tokenId);
  }
}
