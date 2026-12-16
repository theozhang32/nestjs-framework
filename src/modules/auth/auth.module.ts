import { Module } from '@nestjs/common';
import { AppConfigModule } from '../../core/config/app-config.module.js';
import { ConfigModule } from '../system/config/config.module.js';
import { LogininforModule } from '../monitor/logininfor/logininfor.module.js';
import { PermissionModule } from '../system/permission/permission.module.js';
import { RoleModule } from '../system/role/role.module.js';
import { RouteModule } from '../system/route/route.module.js';
import { SystemCacheModule } from '../system/shared/system-cache.module.js';
import { UserModule } from '../system/user/user.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { AuthUserLoader } from './auth-user.loader.js';
import { CaptchaService } from './captcha.service.js';
import { CredentialsService } from './credentials.service.js';
import { JwtAuthProvider } from './jwt-auth.provider.js';
import { LoginSessionService } from './login-session.service.js';
import { PermissionPolicy } from './permission.policy.js';

@Module({
  imports: [
    AppConfigModule,
    SystemCacheModule,
    UserModule,
    RoleModule,
    PermissionModule,
    RouteModule,
    ConfigModule,
    LogininforModule,
  ],
  controllers: [AuthController],
  providers: [
    LoginSessionService,
    JwtAuthProvider,
    AuthUserLoader,
    CredentialsService,
    CaptchaService,
    AuthService,
    PermissionPolicy,
  ],
  exports: [
    CredentialsService,
    AuthUserLoader,
    PermissionPolicy,
    LoginSessionService,
  ],
})
export class AuthModule {}
