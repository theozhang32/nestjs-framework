import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { UserPost } from '../user/user-post.entity.js';
import { PostController } from './post.controller.js';
import { Post } from './post.entity.js';
import { PostService } from './post.service.js';

const entities = MikroOrmModule.forFeature([Post, UserPost]);

@Module({
  imports: [entities],
  controllers: [PostController],
  providers: [PostService],
  exports: [entities, PostService],
})
export class PostModule {}
