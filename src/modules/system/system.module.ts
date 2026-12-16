import { Module } from '@nestjs/common';
import { ConfigModule } from './config/config.module.js';
import { DeptModule } from './dept/dept.module.js';
import { DictModule } from './dict/dict.module.js';
import { JobModule } from './job/job.module.js';
import { PermissionModule } from './permission/permission.module.js';
import { PostModule } from './post/post.module.js';
import { RoleModule } from './role/role.module.js';
import { RouteModule } from './route/route.module.js';
import { SystemCacheModule } from './shared/system-cache.module.js';
import { UserModule } from './user/user.module.js';

/** 系统域：组织权限、字典参数、定时任务、路由 */
@Module({
  imports: [
    SystemCacheModule,
    DeptModule,
    PostModule,
    PermissionModule,
    RoleModule,
    UserModule,
    RouteModule,
    DictModule,
    ConfigModule,
    JobModule,
  ],
  exports: [
    DeptModule,
    PostModule,
    PermissionModule,
    RoleModule,
    UserModule,
    RouteModule,
    DictModule,
    ConfigModule,
    JobModule,
  ],
})
export class SystemModule {}
