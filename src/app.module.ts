/*
 * @Date: 2026-11-24 21:57:02
 * @LastEditors: Theo Zhang
 * @LastEditTime: 2026-12-15 22:21:43
 * @FilePath: /nestjs12/src/app.module.ts
 */
import { AuthenticationModule } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { LoggerModule } from 'nestjs-pino';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AppCacheModule } from './core/cache/app-cache.module.js';
import { AppConfigModule } from './core/config/app-config.module.js';
import { AppConfigService } from './core/config/app-config.service.js';
import { DatabaseModule } from './core/database/database.module.js';
import { pinoParams } from './core/logger/pino.config.js';
import { AppStorageModule } from './core/storage/app-storage.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { MonitorModule } from './modules/monitor/monitor.module.js';
import { NoticeModule } from './modules/notice/notice.module.js';
import { SystemModule } from './modules/system/system.module.js';
import { FileModule } from './modules/file/file.module.js';

@Module({
  imports: [
    AppConfigModule,
    AppCacheModule,
    AppStorageModule,
    DatabaseModule,
    ScheduleModule.forRoot(),
    LoggerModule.forRoot(pinoParams),
    AuthenticationModule.forRootAsync({
      imports: [AppConfigModule],
      inject: [AppConfigService],
      useFactory: (cfg: AppConfigService) => ({
        accessToken: {
          key: cfg.jwtSecret,
          ttl: `${cfg.jwtExpireMinutes}m`,
        },
        refreshToken: false as const,
      }),
    }),
    AuthorizationModule.forRoot(),
    AuthModule,
    FileModule,
    SystemModule,
    MonitorModule,
    NoticeModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
