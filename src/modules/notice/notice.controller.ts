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
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { idListSchema, idSchema } from '../../common/schemas/ids.js';
import {
  ajaxOkSchema,
  ajaxResultSchema,
  tableResultSchema,
} from '../../common/schemas/swagger-response.js';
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
  noticeReadUserViewSchema,
  noticeReadUsersQuerySchema,
  noticeTopResultSchema,
  noticeViewSchema,
  updateNoticeSchema,
  type CreateNotice,
  type MarkRead,
  type MarkReadAll,
  type NoticeListQuery,
  type NoticeReadUsersQuery,
  type UpdateNotice,
} from './notice.schemas.js';

@ApiTags('通知公告')
@Controller('system/notice')
export class NoticeController {
  constructor(private readonly notices: NoticeService) {}

  @ApiOperation({ summary: '分页查询通知公告列表' })
  @ApiOkResponse({
    description: '返回通知公告分页列表',
    standardSchema: tableResultSchema(noticeViewSchema),
  })
  @RequirePerm('system:notice:list')
  @Get('list')
  list(@Query({ schema: noticeListQuerySchema }) query: NoticeListQuery) {
    return this.notices.list(query);
  }

  @ApiOperation({ summary: '查询顶部通知公告' })
  @ApiOkResponse({
    description: '返回顶部通知及未读数',
    standardSchema: noticeTopResultSchema,
  })
  @Can.Anyone()
  @Get('listTop')
  listTop(@CurrentUser() user: AuthUser) {
    return this.notices.listTop(user.userId);
  }

  @ApiOperation({ summary: '标记通知已读' })
  @ApiOkResponse({ description: '操作成功', standardSchema: ajaxOkSchema })
  @Can.Anyone()
  @Post('markRead')
  @HttpCode(HttpStatus.OK)
  markRead(
    @Query({ schema: markReadSchema }) query: MarkRead,
    @CurrentUser() user: AuthUser,
  ) {
    return this.notices.markRead(query.noticeId, user.userId);
  }

  @ApiOperation({ summary: '批量标记通知已读' })
  @ApiOkResponse({ description: '操作成功', standardSchema: ajaxOkSchema })
  @Can.Anyone()
  @Post('markReadAll')
  @HttpCode(HttpStatus.OK)
  markReadAll(
    @Query({ schema: markReadAllSchema }) query: MarkReadAll,
    @CurrentUser() user: AuthUser,
  ) {
    return this.notices.markReadAll(query.ids, user.userId);
  }

  @ApiOperation({ summary: '分页查询已读用户' })
  @ApiOkResponse({
    description: '返回已读用户分页列表',
    standardSchema: tableResultSchema(noticeReadUserViewSchema),
  })
  @RequirePerm('system:notice:list')
  @Get('readUsers/list')
  listReadUsers(
    @Query({ schema: noticeReadUsersQuerySchema })
    query: NoticeReadUsersQuery,
  ) {
    return this.notices.listReadUsers(query);
  }

  @ApiOperation({ summary: '查询通知公告详情' })
  @ApiOkResponse({
    description: '返回通知公告详情',
    standardSchema: ajaxResultSchema(noticeViewSchema),
  })
  @Can.Anyone()
  @Get(':noticeId')
  findOne(@Param('noticeId', { schema: idSchema }) noticeId: number) {
    return this.notices.findOne(noticeId);
  }

  @ApiOperation({ summary: '新增通知公告' })
  @ApiOkResponse({ description: '操作成功', standardSchema: ajaxOkSchema })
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

  @ApiOperation({ summary: '修改通知公告' })
  @ApiOkResponse({ description: '操作成功', standardSchema: ajaxOkSchema })
  @OperLog({ title: '通知公告', businessType: BusinessType.UPDATE })
  @RequirePerm('system:notice:edit')
  @Put()
  update(
    @Body({ schema: updateNoticeSchema }) body: UpdateNotice,
    @CurrentUser() user: AuthUser,
  ) {
    return this.notices.update(body, user.userName);
  }

  @ApiOperation({ summary: '删除通知公告' })
  @ApiOkResponse({ description: '操作成功', standardSchema: ajaxOkSchema })
  @OperLog({ title: '通知公告', businessType: BusinessType.DELETE })
  @RequirePerm('system:notice:remove')
  @Delete(':noticeIds')
  remove(@Param('noticeIds', { schema: idListSchema }) noticeIds: number[]) {
    return this.notices.remove(noticeIds);
  }
}
