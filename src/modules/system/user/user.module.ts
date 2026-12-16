import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { DeptModule } from '../dept/dept.module.js';
import { PostModule } from '../post/post.module.js';
import { RoleModule } from '../role/role.module.js';
import { UserController } from './user.controller.js';
import { UserPost } from './user-post.entity.js';
import { User } from './user.entity.js';
import { UserRole } from './user-role.entity.js';
import { UserService } from './user.service.js';

const entities = MikroOrmModule.forFeature([User, UserRole, UserPost]);

@Module({
  imports: [entities, DeptModule, PostModule, RoleModule],
  controllers: [UserController],
  providers: [UserService],
  exports: [entities, UserService],
})
export class UserModule {}
