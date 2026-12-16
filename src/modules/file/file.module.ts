import { Module } from '@nestjs/common';
import { AppConfigModule } from '../../core/config/app-config.module.js';
import { AppStorageModule } from '../../core/storage/app-storage.module.js';
import { FileController } from './file.controller.js';
import { FileService } from './file.service.js';
import { ProfileStaticController } from './profile-static.controller.js';

@Module({
  imports: [AppConfigModule, AppStorageModule],
  controllers: [FileController, ProfileStaticController],
  providers: [FileService],
  exports: [FileService],
})
export class FileModule {}
