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
import { z } from 'zod';
import { idListSchema, idSchema } from '../../../common/schemas/ids.js';
import {
  ajaxOkSchema,
  ajaxResultSchema,
  tableResultSchema,
} from '../../../common/schemas/swagger-response.js';
import { RequirePerm } from '../../auth/require-perm.js';
import { OperLog } from '../../monitor/operlog/oper-log.decorator.js';
import { BusinessType } from '../../monitor/operlog/oper-log.types.js';
import { PostService } from './post.service.js';
import {
  createPostSchema,
  postListQuerySchema,
  postViewSchema,
  updatePostSchema,
  type CreatePost,
  type PostListQuery,
  type UpdatePost,
} from './post.schemas.js';

@ApiTags('岗位管理')
@Controller('system/post')
export class PostController {
  constructor(private readonly posts: PostService) {}

  @ApiOperation({ summary: '分页查询岗位列表' })
  @ApiOkResponse({
    description: '分页查询岗位列表',
    standardSchema: tableResultSchema(postViewSchema),
  })
  @RequirePerm('system:post:list')
  @Get('list')
  list(@Query({ schema: postListQuerySchema }) query: PostListQuery) {
    return this.posts.list(query);
  }

  @ApiOperation({ summary: '导出岗位数据' })
  @ApiOkResponse({ description: '导出 Excel 文件' })
  @OperLog({ title: '岗位管理', businessType: BusinessType.EXPORT })
  @RequirePerm('system:post:export')
  @Post('export')
  @HttpCode(HttpStatus.OK)
  export(@Query({ schema: postListQuerySchema }) query: PostListQuery) {
    return this.posts.export(query);
  }

  @ApiOperation({ summary: '查询岗位下拉选项' })
  @ApiOkResponse({
    description: '查询岗位下拉选项',
    standardSchema: ajaxResultSchema(z.array(postViewSchema)),
  })
  @Can.Anyone()
  @Get('optionselect')
  options() {
    return this.posts.options();
  }

  @ApiOperation({ summary: '查询岗位详情' })
  @ApiOkResponse({
    description: '查询岗位详情',
    standardSchema: ajaxResultSchema(postViewSchema),
  })
  @RequirePerm('system:post:query')
  @Get(':postId')
  findOne(@Param('postId', { schema: idSchema }) postId: number) {
    return this.posts.findOne(postId);
  }

  @ApiOperation({ summary: '新增岗位' })
  @ApiOkResponse({ description: '新增岗位', standardSchema: ajaxOkSchema })
  @OperLog({ title: '岗位管理', businessType: BusinessType.INSERT })
  @RequirePerm('system:post:add')
  @Post()
  @HttpCode(HttpStatus.OK)
  create(@Body({ schema: createPostSchema }) body: CreatePost) {
    return this.posts.create(body);
  }

  @ApiOperation({ summary: '修改岗位' })
  @ApiOkResponse({ description: '修改岗位', standardSchema: ajaxOkSchema })
  @OperLog({ title: '岗位管理', businessType: BusinessType.UPDATE })
  @RequirePerm('system:post:edit')
  @Put()
  update(@Body({ schema: updatePostSchema }) body: UpdatePost) {
    return this.posts.update(body);
  }

  @ApiOperation({ summary: '删除岗位' })
  @ApiOkResponse({ description: '删除岗位', standardSchema: ajaxOkSchema })
  @OperLog({ title: '岗位管理', businessType: BusinessType.DELETE })
  @RequirePerm('system:post:remove')
  @Delete(':postIds')
  remove(@Param('postIds', { schema: idListSchema }) postIds: number[]) {
    return this.posts.remove(postIds);
  }
}
