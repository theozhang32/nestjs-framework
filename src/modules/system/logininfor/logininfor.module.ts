import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { LogininforController } from './logininfor.controller.js';
import { Logininfor } from './logininfor.entity.js';
import { LogininforService } from './logininfor.service.js';

const entities = MikroOrmModule.forFeature([Logininfor]);

@Module({
  imports: [entities],
  controllers: [LogininforController],
  providers: [LogininforService],
  exports: [entities, LogininforService],
})
export class LogininforModule {}
