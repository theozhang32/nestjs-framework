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

  @Get('list')
  list(@Query({ schema: postListQuerySchema }) query: PostListQuery) {
    return this.posts.list(query);
  }

  @Get('optionselect')
  options() {
    return this.posts.options();
  }

  @Get(':postId')
  findOne(@Param('postId', { schema: idSchema }) postId: number) {
    return this.posts.findOne(postId);
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  create(@Body({ schema: createPostSchema }) body: CreatePost) {
    return this.posts.create(body);
  }

  @Put()
  update(@Body({ schema: updatePostSchema }) body: UpdatePost) {
    return this.posts.update(body);
  }

  @Delete(':postIds')
  remove(@Param('postIds', { schema: idListSchema }) postIds: number[]) {
    return this.posts.remove(postIds);
  }
}
