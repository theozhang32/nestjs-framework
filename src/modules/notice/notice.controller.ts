import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { idListSchema, idSchema } from '../../common/schemas/ids.js';
import type { AuthUser } from '../auth/auth.types.js';
import { RequirePerm } from '../auth/require-perm.js';
import { OperLog } from '../system/operlog/oper-log.decorator.js';
import { BusinessType } from '../system/operlog/oper-log.types.js';
import { NoticeService } from './notice.service.js';
import {
  createNoticeSchema,
  markReadAllSchema,
  markReadSchema,
  noticeListQuerySchema,
  noticeReadUsersQuerySchema,
  updateNoticeSchema,
  type CreateNotice,
  type MarkRead,
  type MarkReadAll,
  type NoticeListQuery,
  type NoticeReadUsersQuery,
  type UpdateNotice,
} from './notice.schemas.js';

@Controller('system/notice')
export class NoticeController {
  constructor(private readonly notices: NoticeService) {}

  @RequirePerm('system:notice:list')
  @Get('list')
  list(@Query({ schema: noticeListQuerySchema }) query: NoticeListQuery) {
    return this.notices.list(query);
  }

  @Can.Anyone()
  @Get('listTop')
  listTop(@CurrentUser() user: AuthUser) {
    return this.notices.listTop(user.userId);
  }

  @Can.Anyone()
  @Post('markRead')
  @HttpCode(HttpStatus.OK)
  markRead(
    @Query({ schema: markReadSchema }) query: MarkRead,
    @CurrentUser() user: AuthUser,
  ) {
    return this.notices.markRead(query.noticeId, user.userId);
  }

  @Can.Anyone()
  @Post('markReadAll')
  @HttpCode(HttpStatus.OK)
  markReadAll(
    @Query({ schema: markReadAllSchema }) query: MarkReadAll,
    @CurrentUser() user: AuthUser,
  ) {
    return this.notices.markReadAll(query.ids, user.userId);
  }

  @RequirePerm('system:notice:list')
  @Get('readUsers/list')
  listReadUsers(
    @Query({ schema: noticeReadUsersQuerySchema })
    query: NoticeReadUsersQuery,
  ) {
    return this.notices.listReadUsers(query);
  }

  @Can.Anyone()
  @Get(':noticeId')
  findOne(@Param('noticeId', { schema: idSchema }) noticeId: number) {
    return this.notices.findOne(noticeId);
  }

  @OperLog({ title: '通知公告', businessType: BusinessType.INSERT })
  @RequirePerm('system:notice:add')
  @Post()
  @HttpCode(HttpStatus.OK)
  create(
    @Body({ schema: createNoticeSchema }) body: CreateNotice,
    @CurrentUser() user: AuthUser,
  ) {
    return this.notices.create(body, user.userName);
  }

  @OperLog({ title: '通知公告', businessType: BusinessType.UPDATE })
  @RequirePerm('system:notice:edit')
  @Put()
  update(
    @Body({ schema: updateNoticeSchema }) body: UpdateNotice,
    @CurrentUser() user: AuthUser,
  ) {
    return this.notices.update(body, user.userName);
  }

  @OperLog({ title: '通知公告', businessType: BusinessType.DELETE })
  @RequirePerm('system:notice:remove')
  @Delete(':noticeIds')
  remove(@Param('noticeIds', { schema: idListSchema }) noticeIds: number[]) {
    return this.notices.remove(noticeIds);
  }
}
