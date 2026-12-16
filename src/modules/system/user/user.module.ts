import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { AppConfigModule } from '../../../core/config/app-config.module.js';
import { FileModule } from '../../file/file.module.js';
import { ConfigModule } from '../config/config.module.js';
import { DeptModule } from '../dept/dept.module.js';
import { PostModule } from '../post/post.module.js';
import { RoleModule } from '../role/role.module.js';
import { ProfileController } from './profile.controller.js';
import { UserController } from './user.controller.js';
import { UserPost } from './user-post.entity.js';
import { User } from './user.entity.js';
import { UserRole } from './user-role.entity.js';
import { UserService } from './user.service.js';

const entities = MikroOrmModule.forFeature([User, UserRole, UserPost]);

@Module({
  imports: [
    entities,
    AppConfigModule,
    FileModule,
    ConfigModule,
    DeptModule,
    PostModule,
    RoleModule,
  ],
  // Profile 须先于 User 注册，避免 `profile` 被 `:userId` 吃掉
  controllers: [ProfileController, UserController],
  providers: [UserService],
  exports: [entities, UserService],
})
export class UserModule {}
