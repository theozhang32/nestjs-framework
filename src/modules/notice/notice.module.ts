import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { NoticeRead } from './notice-read.entity.js';
import { NoticeController } from './notice.controller.js';
import { Notice } from './notice.entity.js';
import { NoticeService } from './notice.service.js';

const entities = MikroOrmModule.forFeature([Notice, NoticeRead]);

@Module({
  imports: [entities],
  controllers: [NoticeController],
  providers: [NoticeService],
  exports: [entities, NoticeService],
})
export class NoticeModule {}
