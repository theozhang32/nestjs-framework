import { Module } from '@nestjs/common';
import { LocalDisk, StorageModule } from '@nestjs/storage';
import { AppConfigModule } from '../config/app-config.module.js';
import { AppConfigService } from '../config/app-config.service.js';
import { PROFILE_DISK, RESOURCE_PREFIX } from './storage.constants.js';

/**
 * 文件盘：开发用 LocalDisk 落在 UPLOAD_DIR；生产可把同一 `profile` disk 换成 S3Disk。
 * 上传业务（FileService / 路由）在 `modules/file`。
 */
@Module({
  imports: [
    AppConfigModule,
    StorageModule.forRootAsync({
      imports: [AppConfigModule],
      inject: [AppConfigService],
      useFactory: (cfg: AppConfigService) => {
        const publicUrl = `${cfg.appUrl.replace(/\/$/, '')}${RESOURCE_PREFIX}`;
        return {
          default: PROFILE_DISK,
          disks: {
            [PROFILE_DISK]: new LocalDisk({
              root: cfg.uploadDir,
              publicUrl,
            }),
          },
        };
      },
    }),
  ],
  exports: [StorageModule],
})
export class AppStorageModule {}
