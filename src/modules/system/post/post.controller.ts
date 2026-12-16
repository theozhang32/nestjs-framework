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
import { idListSchema, idSchema } from '../../../common/schemas/ids.js';
import { RequirePerm } from '../../auth/require-perm.js';
import { OperLog } from '../operlog/oper-log.decorator.js';
import { BusinessType } from '../operlog/oper-log.types.js';
import { PostService } from './post.service.js';
import {
  createPostSchema,
  postListQuerySchema,
  updatePostSchema,
  type CreatePost,
  type PostListQuery,
  type UpdatePost,
} from './post.schemas.js';

@Controller('system/post')
export class PostController {
  constructor(private readonly posts: PostService) {}

  @RequirePerm('system:post:list')
  @Get('list')
  list(@Query({ schema: postListQuerySchema }) query: PostListQuery) {
    return this.posts.list(query);
  }

  @OperLog({ title: '岗位管理', businessType: BusinessType.EXPORT })
  @RequirePerm('system:post:export')
  @Post('export')
  @HttpCode(HttpStatus.OK)
  export(@Query({ schema: postListQuerySchema }) query: PostListQuery) {
    return this.posts.export(query);
  }

  @Can.Anyone()
  @Get('optionselect')
  options() {
    return this.posts.options();
  }

  @RequirePerm('system:post:query')
  @Get(':postId')
  findOne(@Param('postId', { schema: idSchema }) postId: number) {
    return this.posts.findOne(postId);
  }

  @OperLog({ title: '岗位管理', businessType: BusinessType.INSERT })
  @RequirePerm('system:post:add')
  @Post()
  @HttpCode(HttpStatus.OK)
  create(@Body({ schema: createPostSchema }) body: CreatePost) {
    return this.posts.create(body);
  }

  @OperLog({ title: '岗位管理', businessType: BusinessType.UPDATE })
  @RequirePerm('system:post:edit')
  @Put()
  update(@Body({ schema: updatePostSchema }) body: UpdatePost) {
    return this.posts.update(body);
  }

  @OperLog({ title: '岗位管理', businessType: BusinessType.DELETE })
  @RequirePerm('system:post:remove')
  @Delete(':postIds')
  remove(@Param('postIds', { schema: idListSchema }) postIds: number[]) {
    return this.posts.remove(postIds);
  }
}
