import { Controller, Delete, Get, Param, Query } from '@nestjs/common';
import { RequirePerm } from '../../auth/require-perm.js';
import { OperLog } from '../../system/operlog/oper-log.decorator.js';
import { BusinessType } from '../../system/operlog/oper-log.types.js';
import { OnlineService } from './online.service.js';
import {
  onlineListQuerySchema,
  tokenIdSchema,
  type OnlineListQuery,
} from './online.schemas.js';

@Controller('monitor/online')
export class OnlineController {
  constructor(private readonly online: OnlineService) {}

  @RequirePerm('monitor:online:list')
  @Get('list')
  list(@Query({ schema: onlineListQuerySchema }) query: OnlineListQuery) {
    return this.online.list(query);
  }

  @OperLog({ title: '在线用户', businessType: BusinessType.FORCE })
  @RequirePerm('monitor:online:forceLogout')
  @Delete(':tokenId')
  forceLogout(@Param('tokenId', { schema: tokenIdSchema }) tokenId: string) {
    return this.online.forceLogout(tokenId);
  }
}
