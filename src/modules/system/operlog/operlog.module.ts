import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { OperLogInterceptor } from './oper-log.interceptor.js';
import { OperLogController } from './operlog.controller.js';
import { OperLog } from './operlog.entity.js';
import { OperLogService } from './operlog.service.js';

const entities = MikroOrmModule.forFeature([OperLog]);

@Module({
  imports: [entities],
  controllers: [OperLogController],
  providers: [
    OperLogService,
    OperLogInterceptor,
    { provide: APP_INTERCEPTOR, useExisting: OperLogInterceptor },
  ],
  exports: [entities, OperLogService],
})
export class OperLogModule {}
