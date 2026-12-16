import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Notice } from './notice.entity.js';
import { NoticeRead } from './notice-read.entity.js';

@Module({
  imports: [MikroOrmModule.forFeature([Notice, NoticeRead])],
  exports: [MikroOrmModule],
})
export class NoticeModule {}
