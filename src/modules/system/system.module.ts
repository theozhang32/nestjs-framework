import { Module } from '@nestjs/common';
import { ConfigModule } from './config/config.module.js';
import { DeptModule } from './dept/dept.module.js';
import { DictModule } from './dict/dict.module.js';
import { JobModule } from './job/job.module.js';
import { LogininforModule } from './logininfor/logininfor.module.js';
import { OperLogModule } from './operlog/operlog.module.js';
import { PermissionModule } from './permission/permission.module.js';
import { PostModule } from './post/post.module.js';
import { RoleModule } from './role/role.module.js';
import { RouteModule } from './route/route.module.js';
import { SystemCacheModule } from './shared/system-cache.module.js';
import { UserModule } from './user/user.module.js';

/** 系统域：组织权限、字典参数、操作/登录日志、定时任务、路由 */
@Module({
  imports: [
    SystemCacheModule,
    DeptModule,
    PostModule,
    PermissionModule,
    RoleModule,
    UserModule,
    RouteModule,
    OperLogModule,
    DictModule,
    ConfigModule,
    LogininforModule,
    JobModule,
  ],
  exports: [
    DeptModule,
    PostModule,
    PermissionModule,
    RoleModule,
    UserModule,
    RouteModule,
    OperLogModule,
    DictModule,
    ConfigModule,
    LogininforModule,
    JobModule,
  ],
})
export class SystemModule {}
